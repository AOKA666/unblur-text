import { BadgeCheck, Lock, ScanText } from "lucide-react";

const facts = [
  { icon: Lock, text: "Stays on this device" },
  { icon: ScanText, text: "Guesses marked in yellow" },
  { icon: BadgeCheck, text: "3 a day, free" },
];

export function HeroSection() {
  return (
    <section className="relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[300px] bg-[radial-gradient(55%_70%_at_50%_0%,rgba(246,217,123,0.30),transparent_70%)]"
      />
      <div className="shell relative pb-4 pt-6 md:pb-5 md:pt-9">
        <p className="label-xs flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-signal" aria-hidden="true" />
          Local OCR · No account · No watermark
        </p>
        <h1 className="mt-3 max-w-[26ch] font-serif text-[27px] leading-[1.08] tracking-[-0.01em] sm:text-[36px] lg:text-[40px]">
          Turn a blurry screenshot into text you can copy.
        </h1>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <p className="max-w-[54ch] text-[14px] leading-relaxed text-muted md:text-[15px]">
            Drop a screenshot, a scan or a receipt photo. You get a clean copy you can read
            right here, and the words as text when you need them — guessed characters marked.
          </p>
          <ul className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-muted">
            {facts.map((fact) => (
              <li key={fact.text} className="inline-flex items-center gap-1.5">
                <fact.icon className="h-3.5 w-3.5 text-signal" aria-hidden="true" />
                {fact.text}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
