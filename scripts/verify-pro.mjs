// 支付完成后的服务端校验：拿已登录会话打 /api/entitlement、/api/auth/session，并截图 /pricing 与 /activated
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
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const payload = b64({ ...USER, exp: Math.floor(Date.now() / 1000) + 2592000 });
const mac = crypto.createHmac("sha256", env.AUTH_SECRET).update(payload).digest("base64url");
const cookie = `ut:sess=${payload}.${mac}`;

const j = async (p) =>
  JSON.parse(await (await fetch(base + p, { headers: { cookie } })).text());
console.log("session   :", JSON.stringify(await j("/api/auth/session")));
console.log("entitlement:", JSON.stringify(await j("/api/entitlement")));
console.log("entitlement(no cookie):", JSON.stringify(await (await fetch(base + "/api/entitlement")).json()));

const context = await chromium.launchPersistentContext(path.join(root, ".pw-profile"), {
  executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  headless: true,
  viewport: { width: 1280, height: 900 },
  proxy: { server: "http://127.0.0.1:7890", bypass: "localhost,127.0.0.1" },
});
await context.addCookies([{ name: "ut:sess", value: `${payload}.${mac}`, domain: "localhost", path: "/", httpOnly: true }]);
const page = context.pages()[0] ?? (await context.newPage());

for (const [route, file] of [["/pricing", "verify-pricing.png"], ["/activated", "verify-activated.png"], ["/", "verify-home.png"]]) {
  await page.goto(base + route, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(3500);
  await page.screenshot({ path: `scripts/${file}` });
  const text = await page.evaluate(() => document.body.innerText.replace(/\s+/g, " ").slice(0, 700));
  console.log(`--- ${route} ---`);
  console.log(text);
}
await context.close();
