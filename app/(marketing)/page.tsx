import { buildMetadata } from "@/lib/seo";
import { HeroSection } from "@/components/sections/hero-section";
import { StructuredData } from "@/components/structured-data";
import { UnblurTool } from "@/components/tool/unblur-tool";
import { PainSection } from "@/components/sections/pain-section";
import { HowSection } from "@/components/sections/how-section";
import { ExampleSection } from "@/components/sections/example-section";
import { PricingSection } from "@/components/sections/pricing-section";
import { TrustSection } from "@/components/sections/trust-section";
import { FaqSection } from "@/components/sections/faq-section";
import { FinalCtaSection } from "@/components/sections/final-cta-section";

export const metadata = buildMetadata({
  title: "Unblur text online — turn a blurry image into copyable text",
  description:
    "Drop a blurry screenshot or receipt photo. Get a clean copy you can read, the words as text you can copy, with every guessed character marked. 3 a day free.",
  path: "/",
});

export default function HomePage() {
  return (
    <>
      <StructuredData />
      <HeroSection />
      <section className="pb-10 md:pb-14">
        <div className="shell">
          <UnblurTool />
        </div>
      </section>
      <PainSection />
      <HowSection />
      <ExampleSection />
      <PricingSection />
      <TrustSection />
      <FaqSection />
      <FinalCtaSection />
    </>
  );
}
