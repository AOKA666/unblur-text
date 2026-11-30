// 端到端 + 捕获控制台错误
import { chromium } from "playwright-core";

const SITE = process.env.SITE ?? "https://unblur-text.yanweijie2781.workers.dev";
const IMG = String.raw`C:\Users\18441\AppData\Local\Temp\unblur-test\src.webp`;

const browser = await chromium.launch({
  executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  headless: true,
  viewport: { width: 1280, height: 900 },
});
const context = await browser.newContext();
const page = await context.newPage();
page.on("console", (m) => {
  if (m.type() === "error" || m.type() === "warning") console.log(`[console.${m.type()}]`, m.text().slice(0, 200));
});
page.on("pageerror", (e) => console.log("[pageerror]", e.message.slice(0, 300)));
page.on("requestfailed", (r) => console.log("[reqfail]", r.url().slice(0, 120), r.failure()?.errorText));

await page.goto(SITE, { waitUntil: "domcontentloaded" });
await page.waitForSelector('input[type="file"]', { state: "attached" });
await page.waitForTimeout(1500);
if (process.argv[2] === "sample") {
  await page.click("text=Or run the sample receipt");
} else {
  await page.setInputFiles('input[type="file"]', process.argv[2] || IMG);
}
const t0 = Date.now();

for (let i = 0; i < 60; i++) {
  await page.waitForTimeout(2000);
  const state = await page.evaluate(() => {
    const progress = document.body.innerText.match(/(Reading the characters|Detail scan \d+ of \d|Loading|Setting up|re-reading it in detail)[^\n]*/);
    const done = Boolean(document.querySelector(".whitespace-pre-wrap")) || /No words came back/.test(document.body.innerText);
    return { progress: progress ? progress[0] : null, done };
  });
  if (state.done || i % 5 === 4) console.log(`${Math.round((Date.now() - t0) / 1000)}s :: ${state.progress ?? "-"}`);
  if (state.done) break;
}

const header = await page.evaluate(() => {
  const el = Array.from(document.querySelectorAll("span")).find((s) => /·\s\d+×\d+/.test(s.textContent || ""));
  return el ? el.textContent : "(未找到头部)";
});
const text = await page.evaluate(() => document.querySelector(".whitespace-pre-wrap")?.innerText || "(无文本块)");
const warn = await page.evaluate(() => /Not enough resolution/.test(document.body.innerText));
const count = await page.evaluate(() => document.body.innerText.match(/\d+ words to check/)?.[0] || "-");

console.log(`\n用时 ${Math.round((Date.now() - t0) / 1000)}s  头部: ${header}  标记: ${count}  弱质量提示: ${warn ? "有" : "无"}`);
console.log("--- 识别文本（前 18 行）---");
console.log(text.split("\n").slice(0, 18).join("\n"));
await page.screenshot({ path: String.raw`scripts\after-detail-scan.png` });
await browser.close();

