import Link from "next/link";

import { Brand } from "@/components/brand";

const navigation = [
  { href: "#features", label: "Features" },
  { href: "#how-it-works", label: "How it works" },
  { href: "#supported-documents", label: "Supported documents" },
  { href: "/login", label: "Login" },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-ivory">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-8 px-4 py-8 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <div className="max-w-sm">
          <Brand />
          <p className="mt-3 text-sm leading-6 text-stone">
            A calm personal document and renewal ledger for Nepal, built for
            Bikram Sambat and Gregorian dates.
          </p>
        </div>
        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap gap-x-6 gap-y-3 text-sm text-muted"
        >
          {navigation.map((item) => (
            <Link
              className="hover:text-terracotta-deep"
              href={item.href}
              key={item.href}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
