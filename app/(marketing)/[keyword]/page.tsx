import Link from "next/link";
import { buildMetadata } from "@/lib/seo";
import { UnblurTool } from "@/components/tool/unblur-tool";
import { PricingSection } from "@/components/sections/pricing-section";
import { FinalCtaSection } from "@/components/sections/final-cta-section";
import { variants, getVariant } from "@/content/variants";

export function generateStaticParams() {
  return variants.map((variant) => ({ keyword: variant.slug }));
}

export function generateMetadata({ params }: { params: { keyword: string } }) {
  const variant = getVariant(params.keyword);
  if (!variant) return {};
  return buildMetadata({
    title: variant.title,
    description: variant.description,
    path: `/${variant.slug}`,
  });
}

export default function VariantPage({ params }: { params: { keyword: string } }) {
  const variant = getVariant(params.keyword);

  if (!variant) {
    return (
      <section className="shell py-24">
        <h1 className="font-serif text-[32px]">Page not found</h1>
        <p className="mt-3 text-muted">
          Try{" "}
          <Link href="/" className="underline underline-offset-4">
            the main tool
          </Link>
          .
        </p>
      </section>
    );
  }

  return (
    <>
      <section>
        <div className="shell grid gap-8 pb-6 pt-10 md:pt-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,360px)] lg:items-end">
          <div>
            <p className="label-xs flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-signal" aria-hidden="true" />
              {variant.eyebrow}
            </p>
            <h1 className="mt-5 max-w-[16ch] font-serif text-[32px] leading-[1.1] md:text-[44px]">
              {variant.h1}
            </h1>
            <p className="mt-4 max-w-[50ch] text-[15.5px] leading-relaxed text-muted">
              {variant.sub}
            </p>
          </div>

          <ul className="space-y-4">
            {variant.pain.map((line) => (
              <li key={line} className="border-l-2 border-line pl-4">
                <p className="font-serif text-[16px] leading-snug text-ink/80">{line}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="border-b border-line pb-14 md:pb-20">
        <div className="shell">
          <UnblurTool />
        </div>
      </section>

      <section className="border-b border-line bg-white">
        <div className="shell py-16 md:py-20">
          <h2 className="max-w-[22ch] font-serif text-[26px] leading-tight md:text-[32px]">
            What works, and what it won&apos;t fix
          </h2>
          <div className="mt-9 grid gap-px overflow-hidden rounded-xl border border-line bg-line md:grid-cols-3">
            {variant.specifics.map((item) => (
              <div key={item.title} className="bg-white p-6">
                <h3 className="text-[15px] font-medium leading-snug">{item.title}</h3>
                <p className="mt-2 text-[13px] leading-relaxed text-muted">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-b border-line">
        <div className="shell grid gap-10 py-16 md:grid-cols-[0.6fr_1.4fr] md:py-20">
          <div>
            <p className="label-xs">On this page</p>
            <h2 className="mt-3 font-serif text-[26px] leading-tight md:text-[30px]">
              Four questions, answered.
            </h2>
          </div>
          <div>
            {variant.faq.map((item) => (
              <details key={item.q} className="group border-b border-line py-5">
                <summary className="flex cursor-pointer list-none items-start justify-between gap-6 text-[14.5px] font-medium leading-snug">
                  {item.q}
                  <span className="mt-0.5 shrink-0 text-[18px] leading-none text-muted group-open:hidden">
                    +
                  </span>
                  <span className="mt-0.5 hidden shrink-0 text-[18px] leading-none text-muted group-open:block">
                    −
                  </span>
                </summary>
                <p className="mt-2.5 max-w-[62ch] text-[13.5px] leading-relaxed text-muted">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <PricingSection />
      <FinalCtaSection />
    </>
  );
}
