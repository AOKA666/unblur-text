import Link from "next/link";
import { buildMetadata } from "@/lib/seo";
import { PricingSection } from "@/components/sections/pricing-section";
import { FaqSection } from "@/components/sections/faq-section";
import { FinalCtaSection } from "@/components/sections/final-cta-section";
import { FREE_DAILY_IMAGES } from "@/lib/pricing";

export const metadata = buildMetadata({
  title: "Pricing — free for 3 images a day, Pro pass is $24 once",
  description:
    "No subscription and no renewal. The free tier covers 3 images a day with no account; the Pro pass removes the limit and adds 4× upscale and Word export.",
  path: "/pricing",
});

const pricingFaq = [
  {
    q: "Do I need an account to pay?",
    a: "You need a Google account for the Pro pass — that is how the pass follows you to another device. Reading images on the free tier never asks you to sign in.",
  },
  {
    q: "What happens when the free limit resets?",
    a: `The count is stored on your device and rolls over at midnight local time. ${FREE_DAILY_IMAGES} images per day, every day, without an account.`,
  },
  {
    q: "What is the refund policy?",
    a: "Fourteen days from the payment date, no questions asked. Reply to the Waffo receipt and the refund goes back to the same card.",
  },
  {
    q: "Does the Pro pass expire?",
    a: "No. It is a single payment tied to your Google account, not a subscription, so nothing renews and there is nothing to cancel.",
  },
];

export default function PricingPage() {
  return (
    <>
      <section className="border-b border-line">
        <div className="shell py-7 md:py-9">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="label-xs">One payment, no subscription</p>
              <h1 className="mt-2 max-w-[36ch] font-serif text-[26px] leading-[1.12] md:text-[34px]">
                Pay once if you use it weekly. Otherwise stay free.
              </h1>
            </div>
            <p className="max-w-[40ch] text-[13px] leading-relaxed text-muted md:text-right">
              Free is not a demo: {FREE_DAILY_IMAGES} full images a day, clean output, no
              watermark.
            </p>
          </div>
        </div>
      </section>

      <PricingSection compact />
      <FaqSection items={pricingFaq} />
      <FinalCtaSection />

      <div className="shell py-8">
        <p className="text-[12px] text-muted">
          Questions about a payment? Write to{" "}
          <Link href="mailto:hello@unblurtext.site" className="underline underline-offset-4">
            hello@unblurtext.site
          </Link>
          .
        </p>
      </div>
    </>
  );
}
