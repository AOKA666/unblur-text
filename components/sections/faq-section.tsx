import { Plus } from "lucide-react";
import { faqs } from "@/content/faq";

export function FaqSection({ items = faqs }: { items?: { q: string; a: string }[] }) {
  return (
    <section id="faq" className="scroll-mt-20 border-b border-line bg-white">
      <div className="shell py-16 md:py-24">
        <div className="grid gap-10 md:grid-cols-[0.6fr_1.4fr]">
          <div>
            <p className="label-xs">FAQ</p>
            <h2 className="mt-3 max-w-[12ch] font-serif text-[28px] leading-tight md:text-[34px]">
              Questions people actually type.
            </h2>
          </div>
          <div>
            {items.map((item) => (
              <details key={item.q} className="group border-b border-line py-5">
                <summary className="flex cursor-pointer list-none items-start justify-between gap-6 text-[14.5px] font-medium leading-snug">
                  {item.q}
                  <Plus
                    className="mt-0.5 h-4 w-4 shrink-0 text-muted transition-transform group-open:rotate-45"
                    aria-hidden="true"
                  />
                </summary>
                <p className="mt-2.5 max-w-[62ch] text-[13.5px] leading-relaxed text-muted">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
