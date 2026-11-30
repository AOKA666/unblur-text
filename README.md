# Unblur Text

Turns a blurry screenshot, scan or receipt photo into **copyable text**, and marks every
word the reader had to guess. Runs entirely in the browser — the image is never uploaded.

Live target domain: `unblurtext.site`.

## Run it

```bash
npm install
node scripts/fetch-ocr-assets.mjs   # downloads the self-hosted Tesseract engine into public/tesseract (~10 MB)
npm run dev                          # http://localhost:3100
```

Production:

```bash
npm run build
npm run start                        # http://localhost:3100
npm run typecheck                    # optional
```

If the machine can't reach `oauth2.googleapis.com` directly (mainland network), start the server
with a proxy and Node 22 or newer:

```bash
NODE_USE_ENV_PROXY=1 HTTPS_PROXY=http://127.0.0.1:7890 HTTP_PROXY=http://127.0.0.1:7890 npm run start
```

`NODE_USE_ENV_PROXY` only works on Node 22+; on Node 20 the proxy env vars are ignored and Google
token exchange fails with `why=exchange_network` on the callback. Check with `node -v` before
debugging the OAuth code.

The first analysis in a fresh browser downloads ~10 MB of engine + language data from
`/tesseract` and then serves it from cache. Restart `npm run start` after adding files to
`public/` — `next start` reads that directory once at boot.

## Environment

Copy `.env.example` to `.env.local`.

| Variable | Purpose | If missing |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Canonical origin, sitemap, checkout return URL | Falls back to `http://localhost:3100` |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google sign-in, used only to attach the Pro pass to an account | `/api/auth/google/start` returns 503, the header hides "Sign in" |
| `GOOGLE_REDIRECT_URI` | Exact callback registered in Google Cloud Console | Derived from the request origin |
| `AUTH_SECRET` | Signs the session cookie and the OAuth state | Sign-in disabled |
| `WAFFO_MERCHANT_ID` / `WAFFO_PRIVATE_KEY` | Waffo Pancake API key pair (test key first) | `/api/checkout` returns 503, pricing card shows "not connected" |
| `WAFFO_STORE_ID` / `WAFFO_PRODUCT_ID` | Store and $24 one-time product created by `scripts/waffo-setup.mjs` | same as above |
| `NEXT_PUBLIC_OCR_ASSET_BASE` | Where `tesseract.min.js`, `worker.min.js`, `core/`, `lang-data/` live | `/tesseract` |

Payment and sign-in are **not** connected in this build. Nothing can be charged until the
Waffo pair is set, and checkout also refuses when Google sign-in is missing, because the pass
is bound to an account rather than a browser. Both cases answer 503 and the pricing card says
so in plain English.

## Deployment — Cloudflare Workers

Hosted with the OpenNext adapter on Workers (not Pages): the API routes use `node:crypto`
and `Buffer`, which need the Workers runtime plus `nodejs_compat`.

Files: `open-next.config.ts` (no R2 cache — every page is static or rendered per request)
and `wrangler.jsonc` (`main: .open-next/worker.js`, assets on the `ASSETS` binding).

```bash
npm run cf:build      # next build + OpenNext bundle -> .open-next/
npx wrangler deploy   # needs `wrangler login` once
```

Secrets (never committed) must exist on the Worker before sign-in and checkout work:

```bash
npx wrangler secret put GOOGLE_CLIENT_ID      # then GOOGLE_CLIENT_SECRET, AUTH_SECRET,
npx wrangler secret put WAFFO_MERCHANT_ID     # WAFFO_STORE_ID, WAFFO_PRODUCT_ID, WAFFO_PRIVATE_KEY
```

`NEXT_PUBLIC_SITE_URL` is baked in at build time, so build with the production origin:
`NEXT_PUBLIC_SITE_URL=https://unblurtext.site npm run cf:build`.

Windows note: Wrangler 4 auto-detects an OpenNext project and delegates `deploy` to
`opennextjs-cloudflare deploy`, which crashes with `ERR_UNSUPPORTED_ESM_URL_SCHEME ... 'c:'`.
Deploy straight through Wrangler instead:

```powershell
$env:OPEN_NEXT_DEPLOY="1"; node node_modules\wrangler\bin\wrangler.js deploy
```

Measured on the first deploy: 42 assets / 33 MB total, largest file 4.5 MB, Worker
3.98 MB uploaded (858 KB gzip) — inside the Free plan limits (25 MiB per file, 20,000 files,
3 MB gzip Worker).

## Accounts and the Pro pass

Reading never asks for an account. Signing in with Google has exactly one job: the Pro pass
belongs to the account, so it survives a new laptop, a cleared cache, or a different browser.

- `lib/auth.ts` — Google OAuth code flow (no extra dependency), HMAC-signed session cookie
  `ut:sess` (HttpOnly, 30 days), HMAC-signed OAuth state.
- `lib/waffo.ts` — `checkout.authenticated.create()` with `buyerIdentity` = Google subject id
  and `metadata.sub` on the order; `findCompletedProOrder()` reads the order back through the
  GraphQL `onetimeOrders` list (60-second in-process cache).
- `app/api/waffo/webhook` — verifies `x-waffo-signature` with the SDK's `verifyWebhook` and
  acknowledges; Waffo stays the source of truth, the webhook is not used to trust a client.
- `app/api/entitlement` — answers "is this signed-in account Pro?" by querying Waffo, never by
  reading anything the browser sends.

### Testing the login → pay → Pro chain locally

- `npm run orders` — prints the last 20 Waffo one-time orders with status, so you can see whether
  a test payment actually settled (`completed` vs `pending`).
- `npm run e2e:pay` — headless Chrome drives the whole path: minted session cookie → Buy the Pro
  pass → Pancake cashier → sandbox "快速填充 / Visa 成功" → pay → back to `/activated`.
  It launches `playwright-core` against the locally installed Chrome, so no browser download.
- `npm run e2e:verify` — after a payment settles, prints `/api/auth/session` and
  `/api/entitlement` for that account and screenshots `/pricing`, `/activated` and `/`.

Both scripts need the same proxy env as the server when Google or Waffo is unreachable directly.

## How the reading works

1. `lib/ocr/preprocess.ts` — decode, resample up in two steps, grayscale + contrast, unsharp
   mask, optional adaptive threshold and dark-background inversion. Canvas only.
2. `lib/ocr/engine.ts` — loads Tesseract 5 (UMD + self-hosted assets, not bundled) and reads
   with `blocks`/`words` output so every word keeps its bounding box and confidence.
3. `lib/ocr/scan.ts` — runs a first pass; if the mean confidence is low it re-reads with the
   threshold variant and keeps the better result. Pro adds a 4× upscale pass.
4. `lib/ocr/types.ts` — confidence bands: `solid` ≥ 80, `check` 55–79, `guess` < 55.

The UI marks words in the last two bands and links each one to its box in the image, so the
guess is visible instead of silently corrected.

### The strong engine (PaddleOCR)

Tesseract has no line detector, so a photographed page arrives as word-shaped noise. When every
Tesseract pass still scores below 60, `lib/ocr/scan.ts` falls through to `lib/ocr/paddle.ts`:
PP-OCRv4 detection + recognition ONNX models running in the browser through ONNX Runtime Web's
wasm backend. Nothing leaves the machine, and the ~30 MB is only downloaded when a scan actually
reaches that point (`/ocr/*` in `public/`, first run shows "Loading the strong OCR engine").

Two details that cost a day to get right:

- The runtime must be the wasm-only build (`ort.wasm.min.js`), not `ort.min.js` — the default
  bundle asks for the jsep (WebGPU) artefact and 404s on a static host.
- CTC decoding indexes the character list directly: class 0 is the blank, classes 1…n are the
  dictionary in order, and the last class is the space. Offsetting the index by one turns every
  letter into the neighbouring dictionary entry — 95 % confident Chinese-looking garbage.

A weak result now names its cause: the panel measures the median line height in the upload and
says e.g. "Each line of text is about 8 px tall in your 859×644 upload; recognisers need roughly
20 px", instead of leaving the user to guess why the words read like noise.

The result panel ships two payloads from one pass: the text (copy, `.txt`, `.docx` on Pro) and
the cleaned `.jpg` the reader worked from — resampled and contrast-lifted, never generated. The
image answers the "make it readable" half of the query; the text is the differentiator, because
every competing tool for `unblur text` returns only a picture.

## Layout

```
app/
  (marketing)/page.tsx              home: hero, tool, problem, how, example, pricing, trust, faq
  (marketing)/[keyword]/page.tsx    two intent pages generated from content/variants.ts
  (marketing)/pricing|privacy|terms
  activated/page.tsx                post-checkout: polls Waffo until the order is completed
  api/
    auth/google/start|callback      Google OAuth code flow
    auth/session                    who is signed in, and whether that account is Pro
    checkout|entitlement
    waffo/webhook                   signature check + acknowledgement
components/
  account-menu.tsx                  header sign-in / sign-out, Pro badge
  entitlement-sync.tsx              refetches the plan on load and on tab focus
  tool/unblur-tool.tsx              dropzone, paste, quota, progress, sample
  tool/result-panel.tsx             image + boxes, marked text, copy/export
  sections/*.tsx                    page sections, fixed order per page anatomy
content/                            faq, example output, variant copy
lib/                                auth, waffo, ocr/, site, seo, pricing, quota, entitlement
public/tesseract/                   OCR engine assets (fetched by script, git-ignored)
public/samples/                     sample receipt + screenshot, generated by scripts/make-samples.ps1
scripts/waffo-setup.mjs             creates the Pancake store + $24 product, prints the IDs
```

Free tier: `FREE_DAILY_IMAGES = 3` per day in `localStorage`, no account, no watermark.
Pro pass: `$24` once, bound to the Google account, verified by `/api/entitlement` against
the completed Waffo order.

## Deploy

1. Push the repo, import it in Vercel (framework preset: Next.js, no build overrides).
2. Set the four variables above; `NEXT_PUBLIC_SITE_URL=https://unblurtext.site`.
3. Point `unblurtext.site` at Vercel (Cloudflare DNS: `A`/`CNAME` to Vercel, proxied off
   until the certificate is issued, then proxied on).
4. `node scripts/fetch-ocr-assets.mjs` must run in the build step if `public/tesseract/` is
   not committed: add it to `npm run build` as `node scripts/fetch-ocr-assets.mjs && next build`.
5. Submit `https://unblurtext.site/sitemap.xml` in Search Console after the first deploy.

## Known limits

- English only in this build; each extra language is another model download.
- Handwriting mostly fails; neat block capitals sometimes pass.
- Deliberately pixelated or mosaicked text is **not** recoverable and is not promised —
  the copy says so on the page and in the FAQ.
- Quota and the Pro token live in `localStorage`, so they are per browser, not per person.
