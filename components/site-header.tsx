import Link from "next/link";
import { AccountMenu } from "@/components/account-menu";
import { nav } from "@/lib/site";

function Mark() {
  return (
    <span className="grid h-8 w-8 place-items-center rounded-md border border-line bg-white">
      <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
        <rect x="1.5" y="1.5" width="15" height="15" rx="1.5" fill="none" stroke="#15130F" strokeWidth="1.2" />
        <path d="M4.6 12.6 7 5.4h.9l2.4 7.2" stroke="#15130F" strokeWidth="1.1" fill="none" strokeLinecap="round" />
        <path d="M5.5 10.3h4.2" stroke="#D2410B" strokeWidth="1.1" />
      </svg>
    </span>
  );
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-paper/90 backdrop-blur">
      <div className="shell flex h-16 items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5" aria-label="Unblur Text home">
          <Mark />
          <span className="text-[15px] font-semibold tracking-tight">
            unblur<span className="text-muted">text</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-7 md:flex" aria-label="Sections">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-[13.5px] text-muted transition-colors hover:text-ink"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/pricing"
            className="hidden text-[13.5px] text-muted transition-colors hover:text-ink sm:block"
          >
            Pricing
          </Link>
          <AccountMenu />
          <Link
            href="/#tool"
            className="inline-flex h-9 items-center rounded-lg border border-line bg-white px-3.5 text-[13px] font-medium transition-colors hover:border-ink/40"
          >
            Open a screenshot
          </Link>
        </div>
      </div>
    </header>
  );
}
