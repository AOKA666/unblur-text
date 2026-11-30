import { NextResponse } from "next/server";
import { WebhookEventType, verifyWebhook } from "@waffo/pancake-ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* Waffo is the source of truth: the Pro state is read back through the
   GraphQL order list, so this handler only needs to verify the signature and
   acknowledge. Orders are matched by the buyer subject id stored in metadata. */

export async function POST(request: Request) {
  const raw = await request.text();
  const signature = request.headers.get("x-waffo-signature");

  try {
    const event = verifyWebhook<{
      orderId?: string;
      buyerEmail?: string;
      orderMetadata?: Record<string, string>;
    }>(raw, signature);

    if (event.eventType === WebhookEventType.OrderCompleted) {
      console.info("[waffo] order.completed", event.data?.orderId ?? "");
    }

    return new NextResponse("OK", { status: 200, headers: { "Content-Type": "text/plain" } });
  } catch {
    return new NextResponse("Invalid signature", { status: 401 });
  }
}
