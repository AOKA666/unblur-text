import { readFileSync } from "node:fs";
import { WaffoPancake } from "@waffo/pancake-ts";

const env = Object.fromEntries(
  readFileSync(".env.local", "utf8")
    .split(/\r?\n/)
    .filter((line) => line.includes("=") && !line.startsWith("#"))
    .map((line) => [line.slice(0, line.indexOf("=")), line.slice(line.indexOf("=") + 1)]),
);

const der = env.WAFFO_PRIVATE_KEY.replace(/\s+/g, "");
const lines = der.match(/.{1,64}/g).join("\n");
const client = new WaffoPancake({
  merchantId: env.WAFFO_MERCHANT_ID,
  privateKey: `-----BEGIN PRIVATE KEY-----\n${lines}\n-----END PRIVATE KEY-----\n`,
});

const query = `query CheckOrders($storeId: String!) {
  onetimeOrders(storeId: $storeId, limit: 20) {
    id
    status
    buyerEmail
    metadata
    createdAt
  }
}`;

const result = await client.graphql.query({ query, variables: { storeId: env.WAFFO_STORE_ID } });
console.log(JSON.stringify(result.data, null, 1));
