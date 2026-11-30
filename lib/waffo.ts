import { WaffoPancake } from "@waffo/pancake-ts";

let cached: WaffoPancake | null = null;

function merchantId(): string {
  return process.env.WAFFO_MERCHANT_ID ?? "";
}

/* Accepts the key in any of the shapes people paste from a dashboard: a PEM
   block, a PEM block with literal \n escapes, or bare base64 DER. */
function normalizePrivateKey(raw: string): string {
  const value = raw.trim();
  if (!value) return "";

  if (value.includes("-----BEGIN")) {
    return value.replace(/\\n/g, "\n");
  }

  const der = value.replace(/\s+/g, "");
  const lines = der.match(/.{1,64}/g) ?? [];
  return `-----BEGIN PRIVATE KEY-----\n${lines.join("\n")}\n-----END PRIVATE KEY-----\n`;
}

function privateKey(): string {
  return normalizePrivateKey(process.env.WAFFO_PRIVATE_KEY ?? "");
}

export function waffoConfigured(): boolean {
  return Boolean(
    merchantId() &&
      privateKey() &&
      process.env.WAFFO_PRODUCT_ID &&
      process.env.WAFFO_STORE_ID,
  );
}

function client(): WaffoPancake {
  if (!cached) {
    cached = new WaffoPancake({ merchantId: merchantId(), privateKey: privateKey() });
  }
  return cached;
}

type OrderRow = {
  id: string;
  buyerEmail: string;
  status: string;
  metadata?: Record<string, string> | null;
  createdAt: string;
};

type OrdersResult = { onetimeOrders: OrderRow[] };

/* A Pro purchase is bound to the Google account, not to a browser: the order
   carries the account's Google subject id in its metadata, so signing in on
   another device finds the same purchase. Waffo stays the source of truth —
   nothing is cached as "paid" on our side. */
export async function createProCheckout(user: {
  sub: string;
  email: string;
}): Promise<string> {
  const result = await client().checkout.authenticated.create({
    productId: process.env.WAFFO_PRODUCT_ID as string,
    currency: "USD",
    buyerIdentity: user.sub,
    buyerEmail: user.email,
    successUrl: `${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3100"}/activated`,
    metadata: { plan: "pro", sub: user.sub },
  });

  return result.checkoutUrl;
}

export async function findCompletedProOrder(
  sub: string,
  email: string,
): Promise<OrderRow | null> {  const response = await client().graphql.query<OrdersResult>({
    query: `query($storeId: String!) {
      onetimeOrders(
        storeId: $storeId
        filter: { status: { eq: "completed" } }
        limit: 50
      ) {
        id
        buyerEmail
        status
        metadata
        createdAt
      }
    }`,
    variables: { storeId: process.env.WAFFO_STORE_ID as string },
  });

  const orders = response.data?.onetimeOrders ?? [];
  const lowered = email.trim().toLowerCase();

  return (
    orders.find((order) => order.metadata?.sub === sub) ??
    orders.find((order) => order.buyerEmail?.trim().toLowerCase() === lowered) ??
    null
  );
}

const CACHE_TTL_MS = 60_000;
const cache = new Map<string, { at: number; orderId: string | null }>();

/* Short cache so a page load does not hammer the GraphQL endpoint, but a fresh
   purchase still shows up within a minute. */
export async function resolveProOrder(
  sub: string,
  email: string,
): Promise<{ orderId: string | null; stale: boolean }> {
  const entry = cache.get(sub);
  const now = Date.now();

  if (entry && now - entry.at < CACHE_TTL_MS) {
    return { orderId: entry.orderId, stale: false };
  }

  try {
    const order = await findCompletedProOrder(sub, email);
    cache.set(sub, { at: now, orderId: order?.id ?? null });
    return { orderId: order?.id ?? null, stale: false };
  } catch {
    return { orderId: entry?.orderId ?? null, stale: true };
  }
}

export function forgetProOrder(sub: string) {
  cache.delete(sub);
}

