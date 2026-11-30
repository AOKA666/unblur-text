const steps = [
  {
    n: "01",
    title: "Drop one image",
    body: "JPG, PNG or WebP, up to 20 MB. Paste from the clipboard if that is faster than finding the file.",
  },
  {
    n: "02",
    title: "The pixels get cleaned, then read",
    body: "Upscale, contrast, sharpen. If the first reading comes back weak, a second pass with adaptive threshold runs automatically.",
  },
  {
    n: "03",
    title: "Check the yellow, then take it",
    body: "Every low-confidence word links to its exact box in the image. Copy the text as .txt, or keep the cleaned .jpg you were reading from.",
  },
];

export function HowSection() {
  return (
    <section id="how" className="scroll-mt-20 border-b border-line bg-white">
      <div className="shell py-16 md:py-24">
        <h2 className="max-w-[22ch] font-serif text-[28px] leading-tight md:text-[34px]">
          Three steps, and one of them is the whole product.
        </h2>

        <ol className="mt-12 grid gap-px overflow-hidden rounded-xl border border-line bg-line md:grid-cols-3">
          {steps.map((step) => (
            <li key={step.n} className="bg-white p-7">
              <span className="font-mono text-[12px] text-signal">{step.n}</span>
              <h3 className="mt-3 text-[16px] font-medium leading-snug">{step.title}</h3>
              <p className="mt-2.5 text-[13px] leading-relaxed text-muted">{step.body}</p>
            </li>
          ))}
        </ol>

        <p className="mt-4 text-[12.5px] leading-relaxed text-muted">
          No editor to learn, nothing to configure, no prompt to write.
        </p>
      </div>
    </section>
  );
}
