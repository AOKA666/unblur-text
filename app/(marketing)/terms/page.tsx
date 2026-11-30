import Link from "next/link";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Terms — what the reader can and cannot promise",
  description:
    "The rules for using Unblur Text: no warranty on recognition accuracy, acceptable use, payments and the 14-day refund, and the limits of our liability.",
  path: "/terms",
});

const updated = "26 November 2026";

export default function TermsPage() {
  return (
    <article className="shell max-w-[68ch] py-14 md:py-20">
      <p className="label-xs">Terms</p>
      <h1 className="mt-3 font-serif text-[32px] leading-tight md:text-[40px]">
        What this tool promises, and what it doesn&apos;t.
      </h1>
      <p className="mt-4 text-[13px] text-muted">Last updated {updated}</p>

      <div className="mt-10 space-y-8 text-[14px] leading-[1.75]">
        <section>
          <h2 className="font-serif text-[22px]">1. The service</h2>
          <p className="mt-2 text-muted">
            Unblur Text is a browser-based reading aid. It cleans up an image you supply
            and returns text, marking characters the reader was unsure about. Processing
            happens on your device; we do not store your files.
          </p>
        </section>

        <section>
          <h2 className="font-serif text-[22px]">2. Accuracy</h2>
          <p className="mt-2 text-muted">
            Recognition is probabilistic. Blur, compression, glare, unusual fonts, and
            handwriting all reduce it, and some characters cannot be recovered from the
            image at all. Do not rely on the output for medical, legal, financial, or safety
            decisions without checking the original. The tool is an aid, not a source of
            truth, and no accuracy level is guaranteed.
          </p>
        </section>

        <section>
          <h2 className="font-serif text-[22px]">3. Acceptable use</h2>
          <p className="mt-2 text-muted">
            Use it on images you have the right to read. Do not use it to break a
            confidentiality obligation, to expose personal data belonging to someone else,
            to defeat a redaction you were not authorised to remove, or for any unlawful
            purpose. We do not provide a way to reconstruct deliberately censored material,
            and we will not add one.
          </p>
        </section>

        <section>
          <h2 className="font-serif text-[22px]">4. Your content</h2>
          <p className="mt-2 text-muted">
            You keep all rights in the images you process and the text that comes out. We
            claim no licence over either, because neither is transmitted to us.
          </p>
        </section>

        <section>
          <h2 className="font-serif text-[22px]">5. Payments and refunds</h2>
          <p className="mt-2 text-muted">
            The Pro pass is a one-time payment processed by Waffo, acting as merchant of
            record; it does not renew and there is nothing to cancel. It unlocks the extra
            features on the Google account used at purchase, on any device that account
            signs in from. Refunds are available within 14 days of payment — reply to the
            Waffo receipt and the amount returns to the same card. Beyond that, sales are
            final.
          </p>
        </section>

        <section>
          <h2 className="font-serif text-[22px]">6. Availability</h2>
          <p className="mt-2 text-muted">
            The site is provided as-is, without an uptime commitment. We may change or
            withdraw features, and we may suspend access where usage threatens the service
            or other users.
          </p>
        </section>

        <section>
          <h2 className="font-serif text-[22px]">7. Liability</h2>
          <p className="mt-2 text-muted">
            To the extent permitted by law, our total liability for any claim connected with
            the service is limited to the amount you paid us in the twelve months before the
            claim. We are not liable for indirect losses, lost profits, or losses caused by
            relying on an incorrect reading. Nothing here limits liability for fraud or for
            matters that cannot lawfully be limited.
          </p>
        </section>

        <section>
          <h2 className="font-serif text-[22px]">8. Changes and contact</h2>
          <p className="mt-2 text-muted">
            We update these terms by changing this page and its date. Continuing to use the
            site after a change means you accept the new version. Questions go to{" "}
            <a href="mailto:hello@unblurtext.site" className="underline underline-offset-4">
              hello@unblurtext.site
            </a>
            .
          </p>
        </section>
      </div>

      <p className="mt-10 text-[13px] text-muted">
        See also{" "}
        <Link href="/privacy" className="underline underline-offset-4">
          the privacy page
        </Link>
        .
      </p>
    </article>
  );
}
