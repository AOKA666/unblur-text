import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

/* Pulls the local OCR engine into public/tesseract so the reader runs from our
   own origin. Run once after npm install: node scripts/fetch-ocr-assets.mjs */

const OUT = path.resolve(process.cwd(), "public", "tesseract");

const CANDIDATES = {
  "tesseract.min.js": [
    "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js",
    "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.0/dist/tesseract.min.js",
    "https://unpkg.com/tesseract.js@5.1.1/dist/tesseract.min.js",
  ],
  "worker.min.js": [
    "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/worker.min.js",
    "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.0/dist/worker.min.js",
  ],
  "core/tesseract-core-simd-lstm.wasm.js": [
    "https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.0/tesseract-core-simd-lstm.wasm.js",
  ],
  "core/tesseract-core-simd-lstm.wasm": [
    "https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.0/tesseract-core-simd-lstm.wasm",
  ],
  "core/tesseract-core-lstm.wasm.js": [
    "https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.0/tesseract-core-lstm.wasm.js",
  ],
  "core/tesseract-core-lstm.wasm": [
    "https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.0/tesseract-core-lstm.wasm",
  ],
  "core/tesseract-core-simd.wasm.js": [
    "https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.0/tesseract-core-simd.wasm.js",
    "https://cdn.jsdelivr.net/npm/tesseract.js-core@5.0.0/tesseract-core-simd.wasm.js",
    "https://cdn.jsdelivr.net/npm/tesseract.js-core@4.0.4/tesseract-core-simd.wasm.js",
  ],
  "core/tesseract-core-simd.wasm": [
    "https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.0/tesseract-core-simd.wasm",
    "https://cdn.jsdelivr.net/npm/tesseract.js-core@4.0.4/tesseract-core-simd.wasm",
  ],
  "core/tesseract-core.wasm.js": [
    "https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.0/tesseract-core.wasm.js",
    "https://cdn.jsdelivr.net/npm/tesseract.js-core@4.0.4/tesseract-core.wasm.js",
  ],
  "core/tesseract-core.wasm": [
    "https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.0/tesseract-core.wasm",
    "https://cdn.jsdelivr.net/npm/tesseract.js-core@4.0.4/tesseract-core.wasm",
  ],
  "lang-data/eng.traineddata.gz": [
    "https://cdn.jsdelivr.net/npm/@tesseract.js-data/eng@1.0.0/4.0.0_best_int/eng.traineddata.gz",
    "https://cdn.jsdelivr.net/npm/@tesseract.js-data/eng@1.0.0/4.0.0/eng.traineddata.gz",
    "https://raw.githubusercontent.com/naptha/tessdata/gh-pages/4.0.0_best/eng.traineddata.gz",
  ],
};

async function download(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status}`);
  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.length < 1000) throw new Error("too small");
  return buffer;
}

let failures = 0;

for (const [relative, urls] of Object.entries(CANDIDATES)) {
  const target = path.join(OUT, relative);
  await mkdir(path.dirname(target), { recursive: true });
  let saved = false;

  for (const url of urls) {
    try {
      const buffer = await download(url);
      await writeFile(target, buffer);
      console.log(`ok  ${relative}  ${(buffer.length / 1024).toFixed(0)} KB  <- ${url}`);
      saved = true;
      break;
    } catch (error) {
      console.log(`miss ${relative}  ${url}  (${error.message})`);
    }
  }

  if (!saved) {
    failures += 1;
    console.log(`FAILED ${relative}`);
  }
}

if (failures > 0) {
  console.log(`\n${failures} asset(s) missing. The tool will not read images until they exist.`);
  process.exitCode = 1;
} else {
  console.log("\nAll OCR assets are in public/tesseract.");
}
