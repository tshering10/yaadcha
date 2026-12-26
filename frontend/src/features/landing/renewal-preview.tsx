import { Bell, Check, Clock3, MessageSquare } from "lucide-react";

export function RenewalPreview() {
  return (
    <div className="mx-auto w-full max-w-[480px]">
      <article
        aria-label="Illustrative upcoming passport renewal"
        className="rounded-xl border border-line bg-paper p-5 shadow-[0_12px_32px_-16px_rgba(34,33,31,0.12)] sm:p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-stone">
              Sample renewal preview
            </p>
            <h2 className="mt-2 font-serif text-[23px] leading-tight text-ink">
              Nepal e-Passport
            </h2>
            <p className="mt-1 text-[13px] text-stone">
              Department of Passports · Tripureshwor
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-gold bg-gold-wash px-2.5 py-1 text-xs font-medium text-[#5b4315]">
            <Clock3 aria-hidden="true" size={13} />
            Upcoming
          </span>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 rounded-md border border-[#eae2d5] bg-[#f4f0ec] p-3.5 sm:p-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-stone">
              Bikram Sambat
            </p>
            <p className="mt-1 font-mono text-[13px] tabular-nums text-ink">
              2083-10-18 BS
            </p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-stone">
              Gregorian
            </p>
            <p className="mt-1 font-mono text-[13px] tabular-nums text-ink">
              2027-02-01 AD
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#eae2d5] pb-4">
          <span className="inline-flex items-center gap-2 font-mono text-[13px] tabular-nums text-terracotta-deep">
            <Bell aria-hidden="true" size={15} />
            37 days left
          </span>
          <span className="font-mono text-[11px] text-stone">
            EMAIL REMINDERS
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 text-xs text-stone">
          <span>Alerts set for 30 and 7 days prior</span>
          <span className="inline-flex items-center gap-1.5 rounded-sm border border-line px-2 py-1 text-muted">
            <MessageSquare
              aria-hidden="true"
              className="text-terracotta-deep"
              size={13}
            />
            SMS demo mode
          </span>
        </div>
      </article>

      <article className="mt-4 flex items-center justify-between gap-4 rounded-lg border border-line bg-beige px-5 py-4">
        <div>
          <h3 className="text-sm font-semibold text-ink">
            Bagmati vehicle bluebook
          </h3>
          <p className="mt-1 font-mono text-[11px] text-stone">
            Last renewed · 2083-04-12 BS
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-paper px-2.5 py-1 text-xs text-muted">
          <Check aria-hidden="true" size={13} />
          Renewed
        </span>
      </article>
    </div>
  );
}
