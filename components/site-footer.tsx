import Link from "next/link";
import { site } from "@/lib/site";

const columns = [
  {
    title: "Tool",
    links: [
      { href: "/#tool", label: "Open a screenshot" },
      { href: "/#example", label: "Example output" },
      { href: "/pricing", label: "Pricing" },
    ],
  },
  {
    title: "Pages",
    links: [
      { href: "/unblur-text-in-screenshot", label: "Unblur a screenshot" },
      { href: "/read-blurry-text-from-image", label: "Read a blurry photo" },
      { href: "/#faq", label: "FAQ" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/privacy", label: "Privacy" },
      { href: "/terms", label: "Terms" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-white/60">
      <div className="shell grid gap-10 py-14 md:grid-cols-[1.3fr_repeat(3,0.7fr)]">
        <div>
          <p className="font-serif text-[22px] leading-snug">{site.tagline}</p>
          <p className="mt-3 max-w-xs text-[13px] leading-relaxed text-muted">
            A small tool for one job: getting the words out of an image that
            shouldn&apos;t have been that blurry.
          </p>
        </div>
        {columns.map((column) => (
          <div key={column.title}>
            <p className="label-xs">{column.title}</p>
            <ul className="mt-4 space-y-2.5">
              {column.links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-[13.5px] text-muted transition-colors hover:text-ink"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-line">
        <div className="shell flex flex-col gap-2 py-5 text-[12px] text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {site.name}. Runs in your browser, not on our servers.
          </p>
          <p>No ad pixels. No account to read. No watermark.</p>
        </div>
      </div>
    </footer>
  );
}
