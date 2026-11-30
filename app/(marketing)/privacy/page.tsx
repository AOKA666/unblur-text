import Link from "next/link";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Privacy — your images never leave your device",
  description:
    "What Unblur Text stores (almost nothing), how images are processed, what Waffo receives when you pay, and how to delete the little that remains.",
  path: "/privacy",
});

const updated = "27 November 2026";

export default function PrivacyPage() {
  return (
    <article className="shell max-w-[68ch] py-14 md:py-20">
      <p className="label-xs">Privacy</p>
      <h1 className="mt-3 font-serif text-[32px] leading-tight md:text-[40px]">
        Your images never leave your device.
      </h1>
      <p className="mt-4 text-[13px] text-muted">Last updated {updated}</p>

      <div className="mt-8 rounded-xl border border-line bg-white p-5">
        <p className="text-[14px] leading-relaxed">
          <strong className="font-medium">The short version.</strong> The reader runs inside
          your browser. There is no upload endpoint in this build, so your image is not
          sent to us, stored by us, or used to train anything. This site keeps two small
          values in your browser&apos;s local storage, plus a session cookie if you choose
          to sign in for the Pro pass, and nothing else.
        </p>
      </div>

      <div className="mt-10 space-y-8 text-[14px] leading-[1.75]">
        <section>
          <h2 className="font-serif text-[22px]">1. What happens to the image</h2>
          <p className="mt-2 text-muted">
            When you drop a file, it is decoded into memory in the page, cleaned up on a
            canvas, and read by the Tesseract engine that loads from this domain. The
            processed copy lives only in this tab. Closing the tab, reloading, or pressing
            &ldquo;New image&rdquo; discards it. We do not receive the file, the pixels, or
            the extracted text.
          </p>
        </section>

        <section>
          <h2 className="font-serif text-[22px]">2. What is stored on your device</h2>
          <ul className="mt-2 space-y-2 text-muted">
            <li>
              <code className="rounded bg-ink/5 px-1.5 py-0.5 font-mono text-[12.5px]">ut:usage</code>{" "}
              — today&apos;s date and how many images you have read, so the free counter resets
              at midnight. Deleted when you clear site data.
            </li>
            <li>
              <code className="rounded bg-ink/5 px-1.5 py-0.5 font-mono text-[12.5px]">ut:entitlement</code>{" "}
              — present only if the Pro pass is active on your account; it caches the plan the
              server read back from Waffo.
            </li>
          </ul>
          <p className="mt-3 text-muted">
            There is no analytics script in this build and no advertising pixel. The only
            cookie the site sets is a signed session cookie (
            <code className="rounded bg-ink/5 px-1.5 py-0.5 font-mono text-[12.5px]">ut:sess</code>
            ), and only after you choose to sign in with Google for the Pro pass.
          </p>
        </section>

        <section>
          <h2 className="font-serif text-[22px]">3. Signing in with Google</h2>
          <p className="mt-2 text-muted">
            Reading an image never requires an account. Sign-in exists for one purpose: the
            Pro pass is attached to your account instead of a browser. When you sign in, Google
            returns your email address, name and an account identifier; they are stored in a
            signed, HttpOnly cookie in this browser. We keep no user database, and the cookie
            is gone when you sign out or clear site data.
          </p>
        </section>

        <section>
          <h2 className="font-serif text-[22px]">4. Server logs</h2>
          <p className="mt-2 text-muted">
            The hosting provider records standard request logs (IP address, user agent,
            path, timestamp) for security and abuse prevention. Those logs relate to page
            requests, not to the contents of your image, which never travels in a request.
          </p>
        </section>

        <section>
          <h2 className="font-serif text-[22px]">5. Payments</h2>
          <p className="mt-2 text-muted">
            The Pro pass is sold through Waffo Pancake, which acts as merchant of record.
            Waffo receives your email address, card details, and billing country and sends
            the receipt; we read back only the order status and the email on it. Card
            numbers never touch this server. Waffo&apos;s own privacy policy applies to that
            data.
          </p>
        </section>

        <section>
          <h2 className="font-serif text-[22px]">6. Email</h2>
          <p className="mt-2 text-muted">
            If you write to us, we keep the message and your address only long enough to
            answer it, then remove it from the inbox.
          </p>
        </section>

        <section>
          <h2 className="font-serif text-[22px]">6. Your rights</h2>
          <p className="mt-2 text-muted">
            Because we hold almost no personal data, most requests resolve to
            &ldquo;nothing stored on our side.&rdquo; You can still ask what we hold about you,
            ask for correction or deletion, and object to processing. Write to{" "}
            <a href="mailto:privacy@unblurtext.site" className="underline underline-offset-4">
              privacy@unblurtext.site
            </a>{" "}
            and we answer within 30 days. If you are in the EEA or UK, you may also complain
            to your local supervisory authority.
          </p>
        </section>

        <section>
          <h2 className="font-serif text-[22px]">7. Children</h2>
          <p className="mt-2 text-muted">
            The site is not directed at children under 13, and we do not knowingly collect
            data from them. There is nothing to collect beyond the two local values above.
          </p>
        </section>

        <section>
          <h2 className="font-serif text-[22px]">8. Changes</h2>
          <p className="mt-2 text-muted">
            If a future version adds accounts or cloud processing, this page changes before
            that feature ships, not after. The date at the top is the date of the last
            substantive change.
          </p>
        </section>
      </div>

      <p className="mt-10 text-[13px] text-muted">
        See also{" "}
        <Link href="/terms" className="underline underline-offset-4">
          the terms
        </Link>
        .
      </p>
    </article>
  );
}
