#!/usr/bin/env node
/* Creates (or reuses) the Waffo Pancake store and the $24 one-time "Pro pass"
   product, then prints the two IDs to paste into .env.

   Usage:
     $env:WAFFO_MERCHANT_ID="..."; $env:WAFFO_PRIVATE_KEY="..."; node scripts/waffo-setup.mjs
   The private key may be a PEM file path instead:
     $env:WAFFO_PRIVATE_KEY_FILE="C:\keys\private.pem"
*/
import { existsSync, readFileSync } from "node:fs";
import { WaffoPancake, TaxCategory } from "@waffo/pancake-ts";

function loadEnvLocal() {
  if (!existsSync(".env.local")) return;
  for (const line of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
    const match = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
    if (match && !process.env[match[1]]) {
      process.env[match[1]] = match[2].replace(/^"|"$/g, "");
    }
  }
}

loadEnvLocal();

function normalizeKey(value) {
  const raw = (value ?? "").trim();
  if (!raw) return "";
  if (raw.includes("-----BEGIN")) return raw.replace(/\\n/g, "\n");
  const der = raw.replace(/\s+/g, "");
  const lines = der.match(/.{1,64}/g) ?? [];
  return `-----BEGIN PRIVATE KEY-----\n${lines.join("\n")}\n-----END PRIVATE KEY-----\n`;
}

const merchantId = process.env.WAFFO_MERCHANT_ID;
const privateKey = process.env.WAFFO_PRIVATE_KEY_FILE
  ? readFileSync(process.env.WAFFO_PRIVATE_KEY_FILE, "utf8")
  : normalizeKey(process.env.WAFFO_PRIVATE_KEY ?? "");

if (!merchantId || !privateKey) {
  console.error("Set WAFFO_MERCHANT_ID and WAFFO_PRIVATE_KEY (or WAFFO_PRIVATE_KEY_FILE).");
  process.exit(1);
}

const client = new WaffoPancake({ merchantId, privateKey });

const storesResult = await client.graphql.query({
  query: `{ stores { id name status } }`,
});
const stores = storesResult.data?.stores ?? [];

if (stores.length === 0) {
  console.log("No stores yet on this merchant account.");
} else {
  console.log("Existing stores:");
  for (const item of stores) console.log(`  ${item.id}  ${item.name}  (${item.status})`);
}

/* Prefer a store named "Unblur Text" so the checkout page carries this brand
   rather than whatever else lives on the merchant account. */
const STORE_NAME = "Unblur Text";

let store = stores.find((item) => item.name === STORE_NAME) ?? null;

if (!store) {
  const { store: created } = await client.stores.create({ name: STORE_NAME });
  console.log(`Created store ${created.id}`);
  store = created;
} else {
  console.log(`Using store ${store.id} (${store.status})`);
}

const { product } = await client.onetimeProducts.create({
  storeId: store.id,
  name: "Pro pass",
  description: "One-time unlock: no daily limit, 4x upscale, Word export.",
  prices: { USD: { amount: "24.00", taxCategory: TaxCategory.Software } },
});

console.log("");
console.log("Paste these into .env:");
console.log(`WAFFO_STORE_ID=${store.id}`);
console.log(`WAFFO_PRODUCT_ID=${product.id}`);
