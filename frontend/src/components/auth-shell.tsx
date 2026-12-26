import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Brand } from "@/components/brand";

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-ivory">
      <header className="mx-auto flex h-[72px] w-full max-w-[448px] items-center justify-between px-4 sm:px-0">
        <Brand />
        <Link
          className="inline-flex min-h-11 items-center gap-2 text-sm text-muted hover:text-terracotta-deep focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold"
          href="/"
        >
          <ArrowLeft aria-hidden="true" size={16} />
          Home
        </Link>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-8">
        <section className="w-full max-w-[448px] rounded-xl border border-line bg-paper p-6 sm:p-8">
          {children}
        </section>
      </main>

      <footer className="px-4 py-5 text-center font-mono text-xs text-stone">
        Bikram Sambat &amp; Gregorian renewal vault
      </footer>
    </div>
  );
}
