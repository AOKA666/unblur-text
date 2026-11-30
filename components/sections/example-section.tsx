import { example } from "@/content/example";
import { cn } from "@/lib/utils";

function bandBadge(confidence: number) {
  if (confidence >= 80) return "";
  if (confidence >= 55) return "bg-mark/70 rounded-[3px] px-[1px]";
  return "bg-mark-strong/80 rounded-[3px] px-[1px] underline decoration-signal/70 decoration-2 underline-offset-2";
}

export function ExampleSection() {
  return (
    <section id="example" className="scroll-mt-20 border-b border-line">
      <div className="shell py-16 md:py-24">
        <div>
          <p className="label-xs">Real output</p>
          <h2 className="mt-3 max-w-[21ch] font-serif text-[28px] leading-tight md:text-[34px]">
            A receipt photographed at arm&apos;s length.
          </h2>
        </div>

        <div className="mt-10 grid gap-5 lg:grid-cols-2">
          <figure className="overflow-hidden rounded-xl border border-line bg-white">
            <div className="border-b border-line px-4 py-2.5">
              <p className="font-mono text-[11px] text-muted">before · the photo</p>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={example.image}
              alt={example.alt}
              width={1080}
              height={780}
              className="block h-auto w-full"
              loading="lazy"
            />
          </figure>

          <div className="overflow-hidden rounded-xl border border-line bg-white">
            <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5">
              <p className="truncate font-mono text-[11px] text-muted">after · {example.meta}</p>
              <span className="shrink-0 rounded-full bg-mark/60 px-2 py-0.5 text-[10.5px] font-medium">
                {example.flagged} words to check
              </span>
            </div>
            <div className="bg-paper/70 p-4">
              <div className="font-mono text-[12.5px] leading-[1.9]">
                {example.lines.map((line, index) => (
                  <div key={index} className="whitespace-nowrap">
                    {line.words.map((word, wordIndex) => (
                      <span key={wordIndex} className={cn(bandBadge(word.c), "mr-1.5 inline-block")}>
                        {word.t}
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            </div>
            <div className="border-t border-line px-4 py-3">
              <p className="text-[11.5px] leading-relaxed text-muted">{example.caption}</p>
            </div>
          </div>
        </div>

        <p className="mt-4 max-w-[78ch] text-[12.5px] leading-relaxed text-muted">
          Actual output from this tool on the sample that ships with the site: the register
          code came back as <span className="font-mono">@€7</span>, one line as{" "}
          <span className="font-mono">4.490</span>, and a correct{" "}
          <span className="font-mono">36.00</span> was flagged too, at 78%.
        </p>
      </div>
    </section>
  );
}
