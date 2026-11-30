import { PricingCards } from "@/components/pricing-cards";

export function PricingSection({ compact = false }: { compact?: boolean }) {
  return (
    <section id="pricing" className="scroll-mt-20 border-b border-line bg-white">
      <div className={compact ? "shell py-7 md:py-9" : "shell py-16 md:py-24"}>
        {compact ? null : (
          <div>
            <p className="label-xs">Pricing</p>
            <h2 className="mt-3 max-w-[24ch] font-serif text-[28px] leading-tight md:text-[34px]">
              Free is the product. Pro is for the ones you do every week.
            </h2>
          </div>
        )}

        <div className={compact ? "" : "mt-10"}>
          <PricingCards />
        </div>

        <p className="mt-5 max-w-prose text-[12px] leading-relaxed text-muted">
          Prices are in USD and include any applicable taxes at checkout. The Pro pass is
          tied to the Google account you buy with, not to a browser — sign in on another
          device and it is there.
        </p>
      </div>
    </section>
  );
}
