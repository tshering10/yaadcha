import { Menu } from "lucide-react";
import Link from "next/link";

import { Brand } from "@/components/brand";

const navigation = [
  { href: "#features", label: "Features" },
  { href: "#how-it-works", label: "How it works" },
  { href: "#supported-documents", label: "Supported documents" },
];

const primaryLinkClass =
  "inline-flex min-h-11 items-center justify-center rounded-md bg-ink px-[18px] text-sm font-medium text-paper transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-ivory/95 backdrop-blur">
      <div className="mx-auto flex h-[72px] max-w-[1280px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Brand />

        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-8 text-sm text-muted md:flex"
        >
          {navigation.map((item) => (
            <a
              className="transition-colors hover:text-terracotta-deep focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold"
              href={item.href}
              key={item.href}
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-5">
          <Link
            className="hidden min-h-11 items-center px-2 text-sm font-medium text-ink hover:text-terracotta-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold sm:inline-flex"
            href="/login"
          >
            Login
          </Link>
          <Link className={primaryLinkClass} href="/register">
            Get started
          </Link>

          <details className="relative md:hidden">
            <summary
              aria-label="Open navigation menu"
              className="flex size-11 cursor-pointer list-none items-center justify-center rounded-md border border-line bg-paper text-ink hover:bg-beige [&::-webkit-details-marker]:hidden"
            >
              <Menu aria-hidden="true" size={20} strokeWidth={1.8} />
            </summary>
            <nav
              aria-label="Mobile navigation"
              className="absolute right-0 top-[calc(100%+8px)] flex min-w-56 flex-col gap-1 rounded-md border border-line bg-paper p-2 shadow-[0_12px_32px_-8px_rgba(34,33,31,0.12)]"
            >
              {navigation.map((item) => (
                <a
                  className="rounded px-3 py-3 text-sm text-ink hover:bg-beige focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-gold"
                  href={item.href}
                  key={item.href}
                >
                  {item.label}
                </a>
              ))}
              <Link
                className="rounded px-3 py-3 text-sm text-ink hover:bg-beige"
                href="/login"
              >
                Login
              </Link>
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
