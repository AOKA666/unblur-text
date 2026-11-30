import { faqs } from "@/content/faq";
import { site, siteUrl } from "@/lib/site";
import { FREE_DAILY_IMAGES, PRO_PRICE_USD } from "@/lib/pricing";

export function StructuredData() {
  const app = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: site.name,
    url: siteUrl,
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Any browser with JavaScript",
    description: site.description,
    isAccessibleForFree: true,
    offers: [
      {
        "@type": "Offer",
        name: "Free",
        price: "0",
        priceCurrency: "USD",
        description: `${FREE_DAILY_IMAGES} images a day, no account, no watermark.`,
      },
      {
        "@type": "Offer",
        name: "Pro pass",
        price: String(PRO_PRICE_USD),
        priceCurrency: "USD",
        description: "One payment, no renewal: no daily limit, 4× upscale, Word export.",
      },
    ],
    featureList: [
      "Reads text from blurry screenshots, scans and receipt photos",
      "Marks every word the reader had to guess",
      "Runs in the browser; images are never uploaded",
    ],
  };

  const faq = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(app) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faq) }}
      />
    </>
  );
}
