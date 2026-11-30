import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export function FinalCtaSection() {
  return (
    <section className="border-b border-line">
      <div className="shell flex flex-col items-start justify-between gap-8 py-16 md:flex-row md:items-end md:py-24">
        <div>
          <p className="label-xs">Ready when you are</p>
          <h2 className="mt-3 max-w-[22ch] font-serif text-[30px] leading-[1.15] md:text-[38px]">
            One job, done properly: the words out of the image.
          </h2>
        </div>
        <div className="flex flex-col items-start gap-3">
          <Link href="/#tool" className={buttonVariants({ size: "lg" })}>
            Open a screenshot
          </Link>
          <p className="text-[12px] text-muted">3 images a day, free. No account needed.</p>
        </div>
      </div>
    </section>
  );
}
