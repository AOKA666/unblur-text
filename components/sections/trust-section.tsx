import { ShieldOff, Timer, Droplets } from "lucide-react";

const promises = [
  {
    icon: Timer,
    title: "Your image stays here",
    body: "The reader runs in this tab. This build has no upload endpoint, so there is no file to lose.",
  },
  {
    icon: Droplets,
    title: "Nothing is kept",
    body: "Close the tab and the text is gone. No history, no account, no training set built from your files.",
  },
  {
    icon: ShieldOff,
    title: "No watermark",
    body: "Free output is clean. We would rather charge for volume than stamp your document.",
  },
];

export function TrustSection() {
  return (
    <section className="border-b border-line">
      <div className="shell py-16 md:py-24">
        <div className="grid gap-10 md:grid-cols-[0.7fr_1.3fr]">
          <div>
            <p className="label-xs">What we promise</p>
            <h2 className="mt-3 max-w-[16ch] font-serif text-[28px] leading-tight md:text-[34px]">
              Three promises, and one thing we won&apos;t do.
            </h2>
          </div>

          <div>
            <dl className="grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-3">
              {promises.map((promise) => (
                <div key={promise.title} className="bg-white p-5">
                  <promise.icon className="h-4 w-4 text-signal" aria-hidden="true" />
                  <dt className="mt-3 text-[14px] font-medium">{promise.title}</dt>
                  <dd className="mt-1.5 text-[12.5px] leading-relaxed text-muted">{promise.body}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-5 rounded-xl border border-ink/10 bg-ink p-6 text-paper md:p-7">
              <p className="label-xs text-paper/45">The one thing</p>
              <h3 className="mt-2 font-serif text-[22px] leading-snug">
                We won&apos;t pretend to recover censored text.
              </h3>
              <p className="mt-3 max-w-[48ch] text-[13px] leading-relaxed text-paper/70">
                Pixelation and mosaic blur delete the letters. A model that &ldquo;reveals&rdquo;
                them is writing new ones that happen to look plausible. When the pixels are
                gone, this tool says so instead of filling the gap.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
