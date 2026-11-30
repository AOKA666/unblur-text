// 上传一张图，等结果出来，截图并打印提示条
import { chromium } from "playwright-core";

const SITE = process.env.SITE ?? "https://unblur-text.yanweijie2781.workers.dev";
const IMG = process.argv[2];
const OUT = process.argv[3] ?? "shot-result.png";

const browser = await chromium.launch({
  executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  headless: true,
  viewport: { width: 1280, height: 900 },
});
const page = await (await browser.newContext()).newPage();
await page.goto(SITE, { waitUntil: "domcontentloaded" });
await page.waitForSelector('input[type="file"]', { state: "attached" });
await page.waitForTimeout(1500);
await page.setInputFiles('input[type="file"]', IMG);

for (let i = 0; i < 90; i++) {
  await page.waitForTimeout(2000);
  const done = await page.evaluate(
    () =>
      Boolean(document.querySelector(".whitespace-pre-wrap")) ||
      /No words came back/.test(document.body.innerText),
  );
  if (done) break;
}
await page.waitForTimeout(800);
await page.evaluate(() => window.scrollTo(0, 0));
await page.screenshot({ path: OUT, fullPage: false });
const banner = await page.evaluate(() => {
  const node = document.querySelector(".bg-mark\\/20, .bg-amber-50, [class*='amber']");
  return node ? node.innerText.replace(/\s+/g, " ").trim() : null;
});
console.log("banner:", banner);
console.log("saved", OUT);
await browser.close();
