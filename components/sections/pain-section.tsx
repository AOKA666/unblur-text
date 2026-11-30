const lines = [
  "I can read half this receipt. The other half I'm guessing.",
  "Every tool hands me back a sharper picture. I still can't copy the words.",
  "It's the numbers I need, and numbers are exactly what gets invented.",
];

export function PainSection() {
  return (
    <section className="bg-ink text-paper">
      <div className="shell grid gap-12 py-16 md:grid-cols-[0.85fr_1.15fr] md:py-24">
        <div>
          <p className="label-xs text-paper/45">The problem</p>
          <h2 className="mt-4 max-w-[14ch] font-serif text-[28px] leading-[1.15] md:text-[34px]">
            A sharper picture is not what you asked for.
          </h2>
          <p className="mt-5 max-w-[34ch] text-[14px] leading-relaxed text-paper/60">
            You asked for the words. The tools that answer with a PNG ask you to do the
            reading a second time, in a smaller font.
          </p>
        </div>

        <ul className="space-y-7">
          {lines.map((line) => (
            <li key={line} className="border-l-2 border-signal/70 pl-5">
              <p className="font-serif text-[20px] leading-snug text-paper/90 md:text-[23px]">
                {line}
              </p>
            </li>
          ))}
        </ul>
      </div>
      <div className="border-t border-white/10">
        <div className="shell py-5">
          <p className="text-[12.5px] text-paper/50">
            So this tool does the opposite: selectable text, plus a box on every word the
            reader wasn&apos;t sure about.
          </p>
        </div>
      </div>
    </section>
  );
}
