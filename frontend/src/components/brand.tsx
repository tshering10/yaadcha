import Link from "next/link";

function BrandMark() {
  return (
    <svg
      aria-hidden="true"
      className="size-7 shrink-0"
      fill="none"
      viewBox="0 0 24 24"
    >
      <rect
        height="19"
        rx="4"
        stroke="currentColor"
        strokeWidth="1.5"
        width="19"
        x="2.5"
        y="2.5"
      />
      <path
        d="M7.5 8h7m-7 4h7"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.5"
      />
      <path
        d="M17.5 3v5.5"
        stroke="#C66A45"
        strokeLinecap="round"
        strokeWidth="2"
      />
    </svg>
  );
}

export function CompactBrand({ href = "/" }: { href?: string }) {
  return (
    <Link
      aria-label={href === "/dashboard" ? "YaadCha dashboard" : "YaadCha home"}
      className="inline-flex size-10 items-center justify-center text-ink"
      href={href}
    >
      <BrandMark />
    </Link>
  );
}

export function Brand({ href = "/" }: { href?: string }) {
  return (
    <Link
      aria-label={href === "/dashboard" ? "YaadCha dashboard" : "YaadCha home"}
      className="inline-flex shrink-0 items-center gap-2.5 text-ink"
      href={href}
    >
      <BrandMark />
      <span className="font-serif text-[21px] font-semibold tracking-[-0.02em]">
        YaadCha
      </span>
      <span className="hidden text-[12px] font-medium text-terracotta-deep sm:inline">
        याद छ?
      </span>
    </Link>
  );
}
