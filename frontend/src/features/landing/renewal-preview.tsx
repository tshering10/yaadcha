import { Bell, CalendarDays, Check, Clock3 } from "lucide-react";

export function RenewalPreview() {
  return (
    <div className="mx-auto w-full max-w-[480px]">
      <article
        aria-label="YaadCha renewal tracking features"
        className="rounded-xl border border-line bg-paper p-5 shadow-[0_12px_32px_-16px_rgba(34,33,31,0.12)] sm:p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-stone">
              Your document ledger
            </p>
            <h2 className="mt-2 font-serif text-[23px] leading-tight text-ink">
              Keep every date in view
            </h2>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-gold bg-gold-wash px-2.5 py-1 text-xs font-medium text-[#5b4315]">
            <Clock3 aria-hidden="true" size={13} />
            Ahead of time
          </span>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 rounded-md border border-[#eae2d5] bg-[#f4f0ec] p-3.5 sm:p-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-stone">
              Gregorian
            </p>
            <p className="mt-1 text-[13px] text-ink">
              Familiar calendar dates
            </p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-stone">
              Bikram Sambat
            </p>
            <p className="mt-1 text-[13px] text-ink">
              Local calendar dates
            </p>
          </div>
        </div>

        <ul className="mt-4 divide-y divide-[#eae2d5] border-b border-[#eae2d5]">
          <li className="flex items-center gap-3 py-3 text-sm text-ink">
            <CalendarDays
              aria-hidden="true"
              className="shrink-0 text-terracotta-deep"
              size={17}
            />
            Record expiry dates in either calendar
          </li>
          <li className="flex items-center gap-3 py-3 text-sm text-ink">
            <Bell
              aria-hidden="true"
              className="shrink-0 text-terracotta-deep"
              size={17}
            />
            Choose email reminder timing
          </li>
          <li className="flex items-center gap-3 py-3 text-sm text-ink">
            <Check
              aria-hidden="true"
              className="shrink-0 text-terracotta-deep"
              size={17}
            />
            Mark records renewed when complete
          </li>
        </ul>

        <p className="pt-3 text-xs leading-5 text-stone">
          The ledger fills with your documents after you create an account.
        </p>
      </article>
    </div>
  );
}
