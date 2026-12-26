import {
  Bike,
  BookOpen,
  CalendarDays,
  CarFront,
  ContactRound,
  FolderOpen,
  Mail,
  MessageSquare,
  RefreshCw,
  Shield,
} from "lucide-react";
import Link from "next/link";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

import { RenewalPreview } from "./renewal-preview";

const documentTypes = [
  {
    icon: BookOpen,
    name: "Passport",
    detail: "Keep passport expiry dates visible and plan ahead for renewal.",
    note: "5–10 yr cycle",
  },
  {
    icon: ContactRound,
    name: "Citizenship certificate",
    detail: "Keep important identity records and related dates together.",
    note: "Vital record",
  },
  {
    icon: CarFront,
    name: "Driving licence",
    detail: "Track licence renewals and keep the next due date close at hand.",
    note: "5 yr cycle",
  },
  {
    icon: Bike,
    name: "Vehicle bluebook",
    detail: "Remember annual tax and renewal dates for your vehicle.",
    note: "Annual tax",
  },
  {
    icon: Shield,
    name: "Insurance",
    detail: "Keep policy renewal dates for vehicle, health, and life cover.",
    note: "Annual / term",
  },
  {
    icon: FolderOpen,
    name: "Other documents",
    detail: "Add tax, property, professional, and other personal records.",
    note: "Your own list",
  },
];

const features = [
  {
    icon: CalendarDays,
    title: "Bikram Sambat and Gregorian dates",
    description:
      "Designed for the calendars people use in Nepal. Enter a date in BS or AD and keep both formats clear.",
  },
  {
    icon: Mail,
    title: "Email reminders",
    description:
      "Receive a timely email before a saved document reaches its expiry date.",
  },
  {
    icon: MessageSquare,
    title: "SMS demo mode",
    description:
      "SMS delivery is not live yet. The app clearly labels it as demo mode so no one relies on a text that was never sent.",
  },
  {
    icon: RefreshCw,
    title: "Renewal tracking",
    description:
      "Update a document after renewal and keep its next expiry date on your list.",
  },
];

const primaryButtonClass =
  "inline-flex min-h-11 items-center justify-center rounded-md bg-ink px-6 text-sm font-medium text-paper transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold";

const secondaryButtonClass =
  "inline-flex min-h-11 items-center justify-center rounded-md border border-line bg-paper px-6 text-sm font-medium text-ink transition-colors hover:border-muted hover:bg-beige focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold";

export function LandingPage() {
  return (
    <>
      <a
        className="sr-only z-50 rounded bg-paper p-3 text-ink focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        href="#main-content"
      >
        Skip to content
      </a>
      <SiteHeader />

      <main id="main-content">
        <section
          aria-labelledby="hero-title"
          className="border-b border-line bg-ivory"
          id="top"
        >
          <div className="mx-auto grid max-w-[1280px] items-center gap-12 px-4 py-14 sm:px-6 sm:py-16 lg:grid-cols-[1.12fr_0.88fr] lg:gap-16 lg:px-8 lg:py-[72px]">
            <div className="max-w-[650px]">
              <p className="inline-flex items-center gap-2 rounded-full border border-line bg-beige px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
                <span
                  aria-hidden="true"
                  className="size-1.5 rounded-full bg-terracotta"
                />
                Built for Nepal · BS and AD
              </p>
              <h1
                className="mt-7 max-w-[620px] font-serif text-[clamp(2.5rem,5.2vw,3.25rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-ink"
                id="hero-title"
              >
                Never miss an important date again.
              </h1>
              <p className="mt-5 max-w-[620px] text-base leading-6 text-muted sm:text-[17px] sm:leading-[1.65]">
                YaadCha quietly keeps your passports, citizenship records,
                driving licences, vehicle bluebooks, and insurance policies in
                one place—then reminds you before an expiry date catches you off
                guard.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link className={primaryButtonClass} href="/register">
                  Get started — it&apos;s free
                </Link>
                <a className={secondaryButtonClass} href="#how-it-works">
                  See how it works
                </a>
              </div>
            </div>

            <RenewalPreview />
          </div>
        </section>

        <section
          aria-labelledby="how-title"
          className="border-b border-line bg-paper"
          id="how-it-works"
        >
          <div className="mx-auto max-w-[1280px] px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
            <div className="grid gap-4 border-b border-[#eae2d5] pb-6 md:grid-cols-[1.2fr_0.8fr] md:items-end md:gap-10">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-terracotta-deep">
                  How it works
                </p>
                <h2
                  className="mt-2 font-serif text-[28px] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[30px]"
                  id="how-title"
                >
                  Three calm steps to stay prepared
                </h2>
              </div>
              <p className="max-w-[480px] text-sm leading-6 text-stone md:justify-self-end">
                Set up your personal renewal ledger in a few minutes—no complex
                spreadsheets or manual calendar math.
              </p>
            </div>

            <ol className="mt-8 grid gap-8 md:grid-cols-3 md:gap-6">
              <li className="border-t-2 border-ink pt-3">
                <p className="font-mono text-[11px] font-medium uppercase tracking-[0.04em] text-terracotta-deep">
                  Step one
                </p>
                <h3 className="mt-2 font-serif text-[22px] leading-tight text-ink">
                  Add your documents
                </h3>
                <p className="mt-2 text-sm leading-[1.55] text-muted">
                  Enter a document name and expiry date in Bikram Sambat or
                  Gregorian format.
                </p>
              </li>
              <li className="border-t-2 border-gold pt-3">
                <p className="font-mono text-[11px] font-medium uppercase tracking-[0.04em] text-[#5b4315]">
                  Step two
                </p>
                <h3 className="mt-2 font-serif text-[22px] leading-tight text-ink">
                  Choose your reminders
                </h3>
                <p className="mt-2 text-sm leading-[1.55] text-muted">
                  Pick when you would like an email reminder, such as 30 days
                  or 7 days before expiry.
                </p>
              </li>
              <li className="border-t-2 border-terracotta pt-3">
                <p className="font-mono text-[11px] font-medium uppercase tracking-[0.04em] text-terracotta-deep">
                  Step three
                </p>
                <h3 className="mt-2 font-serif text-[22px] leading-tight text-ink">
                  Renew with time to spare
                </h3>
                <p className="mt-2 text-sm leading-[1.55] text-muted">
                  Get a clear reminder before the date arrives and update your
                  record when you renew.
                </p>
              </li>
            </ol>
          </div>
        </section>

        <section
          aria-labelledby="documents-title"
          className="border-b border-line bg-ivory"
          id="supported-documents"
        >
          <div className="mx-auto max-w-[1280px] px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
            <div className="max-w-[680px]">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-terracotta-deep">
                Supported documents
              </p>
              <h2
                className="mt-2 font-serif text-[28px] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[30px]"
                id="documents-title"
              >
                Every vital record in one archive
              </h2>
              <p className="mt-2 text-sm leading-6 text-stone">
                Made for the documents Nepali households and professionals
                renew and keep close.
              </p>
            </div>

            <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {documentTypes.map(({ icon: Icon, name, detail, note }) => (
                <li
                  className="min-h-[150px] rounded-lg border border-line bg-paper p-5 transition-colors hover:border-gold"
                  key={name}
                >
                  <div className="flex items-center justify-between gap-4">
                    <Icon
                      aria-hidden="true"
                      className="text-terracotta-deep"
                      size={20}
                      strokeWidth={1.8}
                    />
                    <span className="font-mono text-[11px] text-stone">
                      {note}
                    </span>
                  </div>
                  <h3 className="mt-4 text-[15px] font-semibold text-ink">
                    {name}
                  </h3>
                  <p className="mt-1.5 text-[13px] leading-[1.5] text-muted">
                    {detail}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section
          aria-labelledby="features-title"
          className="border-b border-line bg-paper"
          id="features"
        >
          <div className="mx-auto grid max-w-[1280px] gap-10 px-4 py-14 sm:px-6 sm:py-16 lg:grid-cols-[0.78fr_1.22fr] lg:gap-16 lg:px-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-terracotta-deep">
                Features
              </p>
              <h2
                className="mt-2 max-w-[390px] font-serif text-[28px] font-semibold leading-[1.18] tracking-[-0.02em] text-ink sm:text-[32px]"
                id="features-title"
              >
                Designed around how Nepal tracks time
              </h2>
              <p className="mt-4 max-w-[430px] text-sm leading-6 text-stone">
                Many reminder apps overlook Bikram Sambat dates or bury useful
                details in noise. YaadCha is built for clarity, familiar
                calendars, and dependable email reminders.
              </p>
            </div>

            <ul className="divide-y divide-[#eae2d5] border-y border-[#eae2d5]">
              {features.map(({ icon: Icon, title, description }) => (
                <li className="flex gap-4 py-5 sm:gap-5 sm:py-6" key={title}>
                  <Icon
                    aria-hidden="true"
                    className="mt-0.5 shrink-0 text-terracotta"
                    size={20}
                    strokeWidth={1.8}
                  />
                  <div>
                    <h3 className="text-[15px] font-semibold leading-5 text-ink">
                      {title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-[1.55] text-muted">
                      {description}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section
          aria-labelledby="get-started-title"
          className="bg-beige"
          id="get-started"
        >
          <div className="mx-auto flex max-w-[1280px] flex-col items-center px-4 py-14 text-center sm:px-6 sm:py-16 lg:px-8 lg:py-[72px]">
            <h2
              className="max-w-[680px] font-serif text-[32px] font-semibold leading-tight tracking-[-0.025em] text-ink sm:text-[40px]"
              id="get-started-title"
            >
              Stay ahead of every expiry date.
            </h2>
            <p className="mt-3 max-w-[580px] text-sm leading-6 text-muted sm:text-base">
              Create your free YaadCha ledger and keep important family and
              personal documents on schedule.
            </p>
            <Link className={`${primaryButtonClass} mt-6`} href="/register">
              Get started
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
