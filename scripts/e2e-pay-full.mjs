// 完整闭环：登录态 → 购买 → 收银台 → 快速填充成功卡 → 支付 → 回跳 /activated → 校验 Pro
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { chromium } from "playwright-core";

const root = process.cwd();
const env = Object.fromEntries(
  fs
    .readFileSync(path.join(root, ".env.local"), "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.trim().startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^['"]|['"]$/g, "")];
    }),
);

const base = env.NEXT_PUBLIC_SITE_URL || "http://localhost:3100";
const USER = { sub: "108256791657505612340", email: "yanweijie2781@gmail.com", name: "Lock John" };
const payload = Buffer.from(JSON.stringify({ ...USER, exp: Math.floor(Date.now() / 1000) + 2592000 })).toString("base64url");
const mac = crypto.createHmac("sha256", env.AUTH_SECRET).update(payload).digest("base64url");

const profileDir = path.join(root, ".pw-profile");
fs.mkdirSync(profileDir, { recursive: true });

const context = await chromium.launchPersistentContext(profileDir, {
  executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  headless: true,
  viewport: { width: 1280, height: 950 },
  args: ["--no-first-run", "--no-default-browser-check"],
  proxy: { server: "http://127.0.0.1:7890", bypass: "localhost,127.0.0.1" },
});
await context.addCookies([{ name: "ut:sess", value: `${payload}.${mac}`, domain: "localhost", path: "/", httpOnly: true }]);
const page = context.pages()[0] ?? (await context.newPage());

const log = (...a) => console.log(...a);
const dump = async (label) => {
  const info = await page.evaluate(() => ({
    url: location.href.slice(0, 150),
    text: document.body.innerText.replace(/\s+/g, " ").slice(0, 1500),
    controls: [...document.querySelectorAll("button,input,select,[role=button],[role=radio],[role=tab]")].map((el) => ({
      t: el.tagName,
      type: el.type || "",
      name: el.name || el.id || el.getAttribute("aria-label") || el.placeholder || "",
      txt: (el.innerText || el.value || "").trim().slice(0, 40),
      dis: el.disabled || false,
    })),
  }));
  log(`--- ${label} ---`);
  log(JSON.stringify(info, null, 2));
  await page.screenshot({ path: `scripts/out-${label}.png`, fullPage: false });
  return info;
};

await page.goto(`${base}/pricing`, { waitUntil: "domcontentloaded" });
await page.getByRole("button", { name: /Buy the Pro pass/i }).click();

let deadline = Date.now() + 90_000;
while (Date.now() < deadline && !/waffo\.ai/.test(page.url())) await page.waitForTimeout(1000);
log("checkout page:", page.url().slice(0, 140));
await page.waitForTimeout(5000);
await dump("step1");

// 第一步：填邮箱 → 继续
await page.locator("input[type=email]").fill(USER.email).catch(() => {});
await page.locator('button[type=submit]').first().click();
await page.waitForTimeout(6000);
await dump("step2");

// 第二步：切到卡支付（如果有 tab）
const cardTab = page.locator('[role=tab], button').filter({ hasText: /银行卡|Card|信用卡/ }).first();
if (await cardTab.count()) { await cardTab.click().catch(() => {}); await page.waitForTimeout(3000); }
await dump("step3");

// 第三步：快速填充「成功」
for (const re of [/成功/, /Success/, /快速填充/]) {
  const btn = page.locator("button,[role=button]").filter({ hasText: re }).first();
  if (await btn.count()) { log("clicking", re); await btn.click().catch(() => {}); await page.waitForTimeout(4000); await dump("step4"); break; }
}

// 第四步：兜底手填（仅当快速填充没生效、卡号为空时）
const panValue = await page.locator('input[name*="number" i], input[name*="pan" i], input[autocomplete="cc-number"]').first().inputValue().catch(() => "");
if (!panValue) {
  log("filling card manually");
  await page.locator('input[name*="pan" i], input[name*="number" i], input[autocomplete="cc-number"]').first().fill("4576 7500 0000 0110").catch(() => {});
  await page.locator('input[name*="exp" i], input[autocomplete="cc-exp"]').first().fill("12/29").catch(() => {});
  await page.locator('input[name*="cvc" i], input[name*="cvv" i], input[autocomplete="cc-csc"]').first().fill("123").catch(() => {});
  await page.locator('input[name*="name" i], input[autocomplete="cc-name"]').first().fill("Test User").catch(() => {});
  await dump("step4b");
} else {
  log("card already filled by quick fill:", panValue);
}

// 第五步：支付（只点 submit 的支付按钮）
const pay = page.locator('button[type=submit]').last();
log("pay button text:", await pay.innerText().catch(() => "?"));
await pay.click().catch((e) => log("pay click failed", e.message));
log("clicked pay, waiting for redirect…");

deadline = Date.now() + 120_000;
let backHome = false;
while (Date.now() < deadline) {
  await page.waitForTimeout(1500);
  if (page.url().includes("localhost:3100")) { backHome = true; break; }
  const t = await page.evaluate(() => document.body.innerText.slice(0, 600)).catch(() => "");
  if (/declined|被拒绝|失败/.test(t)) { log("payment result text:", t.replace(/\s+/g, " ").slice(0, 300)); break; }
}
log("back to site:", backHome, page.url().slice(0, 160));
await dump("final");

if (backHome) {
  const ent = await page.evaluate(async () => JSON.parse(await (await fetch("/api/entitlement")).text()));
  log("entitlement:", JSON.stringify(ent));
  const sess = await page.evaluate(async () => JSON.parse(await (await fetch("/api/auth/session")).text()));
  log("session:", JSON.stringify(sess));
}

await context.storageState({ path: "scripts/pw-state.json" });
await context.close();
