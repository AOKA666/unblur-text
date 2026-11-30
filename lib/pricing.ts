export type PlanId = "free" | "pro";

export type Plan = {
  id: PlanId;
  name: string;
  price: string;
  cadence: string;
  summary: string;
  features: string[];
  cta: string;
  highlight?: boolean;
};

export const FREE_DAILY_IMAGES = 3;

export const PRO_PRICE_USD = 24;

export const plans: Plan[] = [
  {
    id: "free",
    name: "Free",
    price: "$0",
    cadence: "no card, no account",
    summary: "Enough to find out whether your image is recoverable at all.",
    features: [
      "3 images a day, reset at midnight your time",
      "Cleanup pass and character reading",
      "Low-confidence words marked in yellow",
      "Copy the text, or download a .txt",
      "Download the cleaned .jpg you read from",
      "No watermark, ever",
    ],
    cta: "Open a screenshot",
  },
  {
    id: "pro",
    name: "Pro pass",
    price: `$${PRO_PRICE_USD}`,
    cadence: "one payment, no renewal",
    summary: "For people who do this weekly: receipts, invoices, scans, client files.",
    features: [
      "No daily limit",
      "4× upscale for text smaller than 12px",
      "Word (.docx) export with line breaks kept",
      "Second reading pass on the same image",
      "14-day refund, no questions",
    ],
    cta: "Buy the Pro pass",
    highlight: true,
  },
];
