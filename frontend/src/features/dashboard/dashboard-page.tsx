"use client";

import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  FilePlus2,
  Mail,
  MessageSquareText,
  Plus,
  RefreshCw,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { Brand } from "@/components/brand";
import { ApiError, getApi, postApiAction } from "@/lib/api";
import { DashboardSidebar, MobileDashboardHeader } from "./dashboard-sidebar";
import { DocumentDialog } from "./document-dialog";
import type {
  ApiPage,
  CurrentUser,
  DocumentType,
  ReminderLog,
  UserDocument,
} from "./types";

const DOCUMENT_PAGE_SIZE = 8;

interface DashboardData {
  user: CurrentUser;
  documents: ApiPage<UserDocument>;
  upcomingCount: number;
  overdueCount: number;
  nextUpcoming: UserDocument | null;
  documentTypes: DocumentType[];
  reminders: ReminderLog[];
}

async function fetchDashboardData(page: number): Promise<DashboardData> {
  const [
    user,
    documents,
    dueToday,
    upcoming,
    overdue,
    documentTypes,
    reminders,
  ] = await Promise.all([
      getApi<CurrentUser>("/api/users/me/"),
      getApi<ApiPage<UserDocument>>(
        `/api/documents?page=${page}&page_size=${DOCUMENT_PAGE_SIZE}`,
      ),
      getApi<ApiPage<UserDocument>>(
        "/api/documents?expiry_status=today&page_size=1",
      ),
      getApi<ApiPage<UserDocument>>(
        "/api/documents?expiry_status=upcoming&page_size=1",
      ),
      getApi<ApiPage<UserDocument>>(
        "/api/documents?expiry_status=overdue&page_size=1",
      ),
      getApi<ApiPage<DocumentType>>("/api/document-types?page_size=100"),
      getApi<ApiPage<ReminderLog>>("/api/reminder-logs?page_size=5"),
    ]);

  return {
    user,
    documents,
    upcomingCount: dueToday.count + upcoming.count,
    overdueCount: overdue.count,
    nextUpcoming: dueToday.results[0] ?? upcoming.results[0] ?? null,
    documentTypes: documentTypes.results,
    reminders: reminders.results,
  };
}

function localDateInKathmandu(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    day: "2-digit",
    month: "2-digit",
    timeZone: "Asia/Kathmandu",
    year: "numeric",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function daysUntil(expiryDate: string): number {
  const [year, month, day] = expiryDate.split("-").map(Number);
  const [todayYear, todayMonth, todayDay] = localDateInKathmandu()
    .split("-")
    .map(Number);
  const expiry = Date.UTC(year, month - 1, day);
  const today = Date.UTC(todayYear, todayMonth - 1, todayDay);
  return Math.round((expiry - today) / 86_400_000);
}

function formatDate(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    timeZone: "UTC",
    year: "numeric",
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

function countdown(expiryDate: string): string {
  const days = daysUntil(expiryDate);
  if (days === 0) {
    return "Due today";
  }
  if (days < 0) {
    return `${Math.abs(days)} ${Math.abs(days) === 1 ? "day" : "days"} overdue`;
  }
  return `${days} ${days === 1 ? "day" : "days"} left`;
}

function greetingPeriod(): string {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      hourCycle: "h23",
      timeZone: "Asia/Kathmandu",
    }).format(new Date()),
  );
  return hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";
}

function expiryStatus(expiryDate: string): "expired" | "due-soon" | "upcoming" {
  const days = daysUntil(expiryDate);
  if (days < 0) {
    return "expired";
  }
  return days <= 30 ? "due-soon" : "upcoming";
}

function statusPresentation(status: ReturnType<typeof expiryStatus>) {
  if (status === "expired") {
    return {
      label: "Expired",
      className: "border-terracotta bg-[#ffede7] text-[#79300f]",
    };
  }
  if (status === "due-soon") {
    return {
      label: "Due soon",
      className: "border-terracotta bg-[#ffede7] text-[#79300f]",
    };
  }
  return {
    label: "Upcoming",
    className: "border-gold bg-gold-wash text-[#5b4315]",
  };
}

function reminderStatusPresentation(status: ReminderLog["status"]) {
  const presentation: Record<
    ReminderLog["status"],
    { label: string; className: string }
  > = {
    pending: { label: "Pending", className: "border-line bg-beige text-muted" },
    sent: { label: "Sent", className: "border-line bg-beige text-ink" },
    simulated: {
      label: "Demo mode",
      className: "border-gold bg-gold-wash text-[#5b4315]",
    },
    failed: {
      label: "Failed",
      className: "border-terracotta bg-[#ffede7] text-[#79300f]",
    },
    skipped: {
      label: "Skipped",
      className: "border-line bg-paper text-stone",
    },
  };
  return presentation[status];
}

function documentName(
  document: UserDocument,
  documentTypesById: Map<number, string>,
): string {
  return (
    document.nickname.trim() ||
    documentTypesById.get(document.document_type) ||
    "Untitled document"
  );
}

function SmsChannelNote({ channel }: { channel: UserDocument["channel"] }) {
  if (channel === "email") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-stone">
        <Mail aria-hidden="true" size={14} />
        Email reminders
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-terracotta-deep">
      <MessageSquareText aria-hidden="true" size={14} />
      {channel === "both" ? "Email + SMS demo" : "SMS demo mode"}
    </span>
  );
}

function LoadingState() {
  return (
    <div aria-label="Loading your renewal ledger" className="space-y-6" role="status">
      <div className="h-6 w-40 animate-pulse rounded bg-beige" />
      <div className="h-20 animate-pulse rounded-md bg-beige" />
      <div className="h-28 animate-pulse rounded-md bg-beige" />
      <div className="h-64 animate-pulse rounded-md bg-beige" />
      <span className="sr-only">Loading your documents…</span>
    </div>
  );
}

export function DashboardPage() {
  const router = useRouter();
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSignedOut, setIsSignedOut] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const [documentPage, setDocumentPage] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [documentToRenew, setDocumentToRenew] =
    useState<UserDocument | null>(null);
  const [mobileNavigationOpen, setMobileNavigationOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("overview");

  const loadDashboard = useCallback(async (page: number) => {
    setIsLoading(true);
    setError("");
    try {
      const dashboardData = await fetchDashboardData(page);
      setData(dashboardData);
      setDocumentPage(page);
      setIsSignedOut(false);
    } catch (loadError) {
      if (
        loadError instanceof ApiError &&
        (loadError.status === 401 || loadError.status === 403)
      ) {
        setIsSignedOut(true);
      } else {
        setError(
          loadError instanceof Error
            ? loadError.message
            : "We could not load your renewal ledger. Please try again.",
        );
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    fetchDashboardData(1)
      .then((dashboardData) => {
        if (isMounted) {
          setData(dashboardData);
          setDocumentPage(1);
          setIsSignedOut(false);
        }
      })
      .catch((loadError: unknown) => {
        if (!isMounted) {
          return;
        }
        if (
          loadError instanceof ApiError &&
          (loadError.status === 401 || loadError.status === 403)
        ) {
          setIsSignedOut(true);
        } else {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "We could not load your renewal ledger. Please try again.",
          );
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const documentTypesById = useMemo(
    () => new Map(data?.documentTypes.map((type) => [type.id, type.name]) ?? []),
    [data?.documentTypes],
  );

  async function handleLogout() {
    setLogoutError("");
    setIsLoggingOut(true);
    try {
      await postApiAction("/api/auth/logout/", {});
      router.replace("/login");
      router.refresh();
    } catch (logoutFailure) {
      setLogoutError(
        logoutFailure instanceof Error
          ? logoutFailure.message
          : "We could not sign you out. Please try again.",
      );
    } finally {
      setIsLoggingOut(false);
    }
  }

  function openAddDialog() {
    setDocumentToRenew(null);
    setDialogOpen(true);
  }

  function openRenewDialog(document: UserDocument) {
    setDocumentToRenew(document);
    setDialogOpen(true);
  }

  if (isSignedOut) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-ivory px-4 py-10">
        <section className="w-full max-w-md rounded-xl border border-line bg-paper p-7 text-center sm:p-9">
          <Brand />
          <h1 className="mt-8 font-serif text-3xl font-semibold text-ink">
            Your ledger is private.
          </h1>
          <p className="mt-3 text-sm leading-6 text-muted">
            Sign in to see your documents, renewal dates, and reminder history.
          </p>
          <Link
            className="mt-6 inline-flex min-h-11 w-full items-center justify-center rounded-md bg-ink px-4 text-sm font-medium text-paper hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
            href="/login"
          >
            Sign in to YaadCha
          </Link>
        </section>
      </main>
    );
  }

  return (
    <div className="h-dvh overflow-hidden bg-ivory">
      {data && (
        <DashboardSidebar
          activeSection={activeSection}
          documentCount={data.documents.count}
          isLoggingOut={isLoggingOut}
          isOpen={mobileNavigationOpen}
          onClose={() => setMobileNavigationOpen(false)}
          onLogout={() => void handleLogout()}
          onNavigate={setActiveSection}
          user={data.user}
        />
      )}
      {data && (
        <MobileDashboardHeader
          onMenu={() => setMobileNavigationOpen(true)}
        />
      )}

      <main
        className="h-dvh overflow-y-auto overscroll-contain md:ml-[72px] lg:ml-60"
        id="dashboard-content"
      >
        <div className="mx-auto max-w-[1440px] px-4 pb-12 pt-20 sm:px-6 md:px-8 md:pt-8">
          {isLoading && !data ? (
            <LoadingState />
          ) : error && !data ? (
            <section
              className="mx-auto mt-10 max-w-xl rounded-lg border border-terracotta bg-paper p-6"
              role="alert"
            >
              <div className="flex items-start gap-3">
                <AlertCircle
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-terracotta-deep"
                  size={19}
                />
                <div>
                  <h1 className="font-serif text-xl font-semibold text-ink">
                    We couldn&apos;t open your ledger.
                  </h1>
                  <p className="mt-2 text-sm leading-6 text-muted">{error}</p>
                  <button
                    className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-md bg-ink px-4 text-sm font-medium text-paper hover:bg-muted"
                    onClick={() => void loadDashboard(1)}
                    type="button"
                  >
                    <RefreshCw aria-hidden="true" size={15} />
                    Try again
                  </button>
                </div>
              </div>
            </section>
          ) : data ? (
            <>
              <section id="overview" className="scroll-mt-20">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm font-medium text-terracotta-deep">
                    Good {greetingPeriod()}, {data.user.name.split(/\s+/)[0]}.
                  </p>
                  <p className="inline-flex items-center gap-2 text-xs text-stone">
                    <CalendarDays aria-hidden="true" size={14} />
                    {formatDate(localDateInKathmandu())} · Nepal time
                  </p>
                </div>

                <div className="mt-4 flex flex-col items-start justify-between gap-5 xl:flex-row xl:items-end">
                  <div>
                    <h1 className="max-w-3xl font-serif text-[32px] font-semibold leading-[1.12] tracking-[-0.025em] text-ink sm:text-[38px]">
                      A little reminder before it&apos;s too late.
                    </h1>
                    <p className="mt-2 max-w-2xl text-sm leading-6 text-muted sm:text-base">
                      Keep your important documents close and make the next
                      renewal easier.
                    </p>
                  </div>
                  <button
                    className="inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-2 rounded-md bg-ink px-5 text-sm font-medium text-paper transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold sm:w-auto"
                    onClick={openAddDialog}
                    type="button"
                  >
                    <Plus aria-hidden="true" size={17} />
                    Add document
                  </button>
                </div>

                <div className="mt-6 grid overflow-hidden rounded-lg border border-line bg-paper sm:grid-cols-3">
                  <SummaryCard
                    label="Total documents"
                    note={`${data.documentTypes.length} document types available`}
                    value={data.documents.count}
                  />
                  <SummaryCard
                    label="Upcoming renewals"
                    note={
                      data.nextUpcoming
                        ? daysUntil(data.nextUpcoming.expiry_date) === 0
                          ? "Due today"
                          : `Next in ${daysUntil(data.nextUpcoming.expiry_date)} days`
                        : "No expiry dates ahead"
                    }
                    value={data.upcomingCount}
                    variant="gold"
                  />
                  <SummaryCard
                    label="Expired documents"
                    note={
                      data.overdueCount
                        ? "Needs your attention"
                        : "Nothing overdue"
                    }
                    value={data.overdueCount}
                    variant={data.overdueCount ? "terracotta" : "default"}
                  />
                </div>
              </section>

              {error && (
                <p
                  className="mt-5 rounded-md border border-terracotta bg-[#ffede7] px-4 py-3 text-sm text-terracotta-deep"
                  role="alert"
                >
                  {error}
                </p>
              )}
              {logoutError && (
                <p
                  className="mt-5 rounded-md border border-terracotta bg-[#ffede7] px-4 py-3 text-sm text-terracotta-deep"
                  role="alert"
                >
                  {logoutError}
                </p>
              )}

              <section className="mt-10" aria-labelledby="coming-up-title">
                <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-stone">
                      Your dates, in order
                    </p>
                    <h2
                      className="mt-1 font-serif text-[26px] font-semibold tracking-[-0.02em] text-ink"
                      id="coming-up-title"
                    >
                      Coming up
                    </h2>
                  </div>
                  <a
                    className="inline-flex min-h-10 items-center gap-1 text-sm font-medium text-muted underline decoration-gold underline-offset-4 hover:text-terracotta-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                    href="#documents"
                    onClick={() => setActiveSection("documents")}
                  >
                    View documents
                    <ArrowRight aria-hidden="true" size={15} />
                  </a>
                </div>

                {data.documents.results.length ? (
                  <div className="overflow-hidden rounded-lg border border-line bg-paper">
                    {data.documents.results.slice(0, 4).map((document, index) => {
                      const status = statusPresentation(
                        expiryStatus(document.expiry_date),
                      );
                      const isUrgent =
                        expiryStatus(document.expiry_date) !== "upcoming";
                      return (
                        <article
                          className={`flex flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5 ${
                            index > 0 ? "border-t border-[#eae2d5]" : ""
                          }`}
                          key={document.id}
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="break-words text-[15px] font-semibold leading-5 text-ink">
                                {documentName(document, documentTypesById)}
                              </h3>
                              <StatusBadge
                                className={status.className}
                                label={status.label}
                              />
                            </div>
                            <p className="mt-1.5 font-mono text-xs leading-5 text-stone">
                              Expires {document.expiry_date_bs_display} BS
                              <span aria-hidden="true"> · </span>
                              {formatDate(document.expiry_date)} AD
                            </p>
                          </div>
                          <div className="flex items-center justify-between gap-4 sm:justify-end">
                            <div className="text-left sm:text-right">
                              <p
                                className={`font-mono text-lg font-medium ${
                                  isUrgent ? "text-terracotta-deep" : "text-[#5b4315]"
                                }`}
                              >
                                {countdown(document.expiry_date)}
                              </p>
                              <SmsChannelNote channel={document.channel} />
                            </div>
                            <button
                              className={`inline-flex min-h-10 shrink-0 items-center justify-center rounded-md px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold ${
                                isUrgent
                                  ? "bg-terracotta-deep text-paper hover:bg-[#79300f]"
                                  : "border border-line bg-paper text-ink hover:bg-beige"
                              }`}
                              onClick={() => openRenewDialog(document)}
                              type="button"
                            >
                              {isUrgent ? "Renew" : "Update date"}
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <div className="rounded-lg border border-dashed border-line bg-paper px-5 py-7 text-center">
                    <p className="font-serif text-lg font-medium text-ink">
                      Nothing is due just yet
                    </p>
                    <p className="mt-1 text-sm text-muted">
                      Add a document and we&apos;ll keep its next date in view.
                    </p>
                  </div>
                )}
              </section>

              <section
                className="mt-10 scroll-mt-20"
                id="documents"
                aria-labelledby="documents-title"
              >
                <SectionHeading
                  id="documents-title"
                  eyebrow="Your personal archive"
                  title="My documents"
                >
                  <span className="hidden font-mono text-xs text-stone sm:inline">
                    {data.documents.count} total
                  </span>
                </SectionHeading>

                {data.documents.results.length ? (
                  <>
                    <div className="mt-4 hidden overflow-hidden rounded-lg border border-line bg-paper lg:block">
                      <table className="w-full border-collapse text-left">
                        <thead className="bg-[#f4f0ec] text-[11px] font-semibold uppercase tracking-[0.08em] text-stone">
                          <tr>
                            <th className="px-4 py-3" scope="col">
                              Document
                            </th>
                            <th className="px-4 py-3" scope="col">
                              Expiry date
                            </th>
                            <th className="px-4 py-3" scope="col">
                              Status
                            </th>
                            <th className="px-4 py-3" scope="col">
                              Reminder
                            </th>
                            <th className="px-4 py-3 text-right" scope="col">
                              Action
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.documents.results.map((document) => {
                            const status = statusPresentation(
                              expiryStatus(document.expiry_date),
                            );
                            return (
                              <tr
                                className="border-t border-[#eae2d5] text-sm"
                                key={document.id}
                              >
                                <td className="max-w-[260px] px-4 py-3.5">
                                  <span className="block truncate font-medium text-ink">
                                    {documentName(document, documentTypesById)}
                                  </span>
                                  <span className="mt-1 block font-mono text-xs text-stone">
                                    {countdown(document.expiry_date)}
                                  </span>
                                </td>
                                <td className="px-4 py-3.5">
                                  <span className="font-mono text-xs text-ink">
                                    {formatDate(document.expiry_date)} AD
                                  </span>
                                  <span className="mt-1 block font-mono text-xs text-stone">
                                    {document.expiry_date_bs_display} BS
                                  </span>
                                </td>
                                <td className="px-4 py-3.5">
                                  <StatusBadge
                                    className={status.className}
                                    label={status.label}
                                  />
                                </td>
                                <td className="px-4 py-3.5">
                                  <SmsChannelNote channel={document.channel} />
                                </td>
                                <td className="px-4 py-3.5 text-right">
                                  <button
                                    className="min-h-10 rounded-md px-3 text-sm font-medium text-ink underline decoration-gold underline-offset-4 hover:text-terracotta-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                                    onClick={() => openRenewDialog(document)}
                                    type="button"
                                  >
                                    Update date
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                    <div className="mt-4 space-y-3 lg:hidden">
                      {data.documents.results.map((document) => {
                        const status = statusPresentation(
                          expiryStatus(document.expiry_date),
                        );
                        return (
                          <article
                            className="rounded-lg border border-line bg-paper p-4"
                            key={document.id}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <h3 className="break-words text-sm font-semibold text-ink">
                                  {documentName(document, documentTypesById)}
                                </h3>
                                <p className="mt-1 font-mono text-xs text-stone">
                                  {countdown(document.expiry_date)}
                                </p>
                              </div>
                              <StatusBadge
                                className={status.className}
                                label={status.label}
                              />
                            </div>
                            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#eae2d5] pt-3">
                              <div>
                                <p className="font-mono text-xs text-ink">
                                  {formatDate(document.expiry_date)} AD
                                </p>
                                <p className="mt-1 font-mono text-xs text-stone">
                                  {document.expiry_date_bs_display} BS
                                </p>
                              </div>
                              <button
                                className="inline-flex min-h-10 items-center rounded-md border border-line bg-paper px-3 text-sm font-medium text-ink hover:bg-beige focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                                onClick={() => openRenewDialog(document)}
                                type="button"
                              >
                                Update date
                              </button>
                            </div>
                            <div className="mt-2">
                              <SmsChannelNote channel={document.channel} />
                            </div>
                          </article>
                        );
                      })}
                    </div>
                    {(data.documents.previous || data.documents.next) && (
                      <div className="mt-4 flex items-center justify-between">
                        <p aria-live="polite" className="text-xs text-stone">
                          Page {documentPage} of{" "}
                          {Math.ceil(data.documents.count / DOCUMENT_PAGE_SIZE)}
                        </p>
                        <div className="flex gap-2">
                          <button
                            aria-label="Previous page"
                            className="inline-flex min-h-10 items-center gap-1 rounded-md border border-line bg-paper px-3 text-sm text-ink hover:bg-beige disabled:cursor-not-allowed disabled:opacity-50"
                            disabled={!data.documents.previous || isLoading}
                            onClick={() => void loadDashboard(documentPage - 1)}
                            type="button"
                          >
                            <ChevronLeft aria-hidden="true" size={16} />
                            Previous
                          </button>
                          <button
                            aria-label="Next page"
                            className="inline-flex min-h-10 items-center gap-1 rounded-md border border-line bg-paper px-3 text-sm text-ink hover:bg-beige disabled:cursor-not-allowed disabled:opacity-50"
                            disabled={!data.documents.next || isLoading}
                            onClick={() => void loadDashboard(documentPage + 1)}
                            type="button"
                          >
                            Next
                            <ChevronRight aria-hidden="true" size={16} />
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <EmptyDocuments onAdd={openAddDialog} />
                )}
              </section>

              <section
                className="mt-10 scroll-mt-20"
                id="reminders"
                aria-labelledby="reminders-title"
              >
                <SectionHeading
                  eyebrow="A clear record of what happened"
                  id="reminders-title"
                  title="Reminder history"
                >
                  <span className="font-mono text-xs text-stone">
                    Latest activity
                  </span>
                </SectionHeading>
                <div className="mt-4 overflow-hidden rounded-lg border border-line bg-paper">
                  {data.reminders.length ? (
                    data.reminders.map((reminder, index) => {
                      const status = reminderStatusPresentation(reminder.status);
                      const relatedDocument = data.documents.results.find(
                        (document) => document.id === reminder.document,
                      );
                      return (
                        <article
                          className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5 ${
                            index > 0 ? "border-t border-[#eae2d5]" : ""
                          }`}
                          key={reminder.id}
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-ink">
                              {relatedDocument
                                ? documentName(relatedDocument, documentTypesById)
                                : `Document #${reminder.document}`}
                            </p>
                            <p className="mt-1 font-mono text-xs text-stone">
                              {reminder.channel.toUpperCase()} · expiry{" "}
                              {formatDate(reminder.expiry_date)}
                              {reminder.sent_at
                                ? ` · ${formatDate(reminder.sent_at.slice(0, 10))}`
                                : ""}
                            </p>
                          </div>
                          <StatusBadge
                            className={status.className}
                            label={status.label}
                          />
                        </article>
                      );
                    })
                  ) : (
                    <div className="px-5 py-8 text-center">
                      <Clock3
                        aria-hidden="true"
                        className="mx-auto text-stone"
                        size={22}
                        strokeWidth={1.5}
                      />
                      <h3 className="mt-3 font-serif text-lg font-medium text-ink">
                        No reminders yet
                      </h3>
                      <p className="mt-1 text-sm text-muted">
                        Reminder activity will appear here when a date is due.
                      </p>
                    </div>
                  )}
                </div>
                <p className="mt-2 text-xs leading-5 text-stone">
                  SMS reminders are shown as simulated; no text messages are
                  sent in demo mode.
                </p>
              </section>

              <section
                className="mt-10 scroll-mt-20"
                id="account"
                aria-labelledby="account-title"
              >
                <SectionHeading
                  eyebrow="Your account"
                  id="account-title"
                  title="Settings"
                />
                <div className="mt-4 grid gap-4 rounded-lg border border-line bg-paper p-4 sm:grid-cols-2 sm:p-5">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.08em] text-stone">
                      Profile
                    </p>
                    <p className="mt-2 text-sm font-medium text-ink">
                      {data.user.name}
                    </p>
                    <p className="mt-1 break-all text-sm text-muted">
                      {data.user.email}
                    </p>
                    {data.user.district && (
                      <p className="mt-1 text-sm text-muted">
                        {data.user.district}
                      </p>
                    )}
                  </div>
                  <div className="border-t border-[#eae2d5] pt-4 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
                    <p className="text-xs font-semibold uppercase tracking-[0.08em] text-stone">
                      Reminder preferences
                    </p>
                    <p className="mt-2 inline-flex items-center gap-2 text-sm text-ink">
                      {data.user.consent ? (
                        <Check
                          aria-hidden="true"
                          className="text-terracotta-deep"
                          size={16}
                        />
                      ) : (
                        <Mail aria-hidden="true" size={16} />
                      )}
                      {data.user.consent
                        ? "SMS consent enabled"
                        : "Email reminders available"}
                    </p>
                    <p className="mt-1 text-xs leading-5 text-stone">
                      SMS delivery is still in demo mode and no texts are sent.
                    </p>
                  </div>
                </div>
              </section>

              <footer className="mt-12 border-t border-line pt-4 text-center font-mono text-[11px] text-stone">
                YaadCha · Bikram Sambat &amp; Gregorian renewal vault
              </footer>
            </>
          ) : (
            <LoadingState />
          )}
        </div>
      </main>

      {data && dialogOpen && (
        <DocumentDialog
          key={documentToRenew?.id ?? "new"}
          documentRecord={documentToRenew}
          documentTypes={data.documentTypes}
          onClose={() => setDialogOpen(false)}
          onSaved={() => void loadDashboard(1)}
          open={dialogOpen}
          smsConsent={data.user.consent}
        />
      )}
    </div>
  );
}

function SummaryCard({
  label,
  note,
  value,
  variant = "default",
}: {
  label: string;
  note: string;
  value: number;
  variant?: "default" | "gold" | "terracotta";
}) {
  const tone =
    variant === "gold"
      ? "text-[#5b4315]"
      : variant === "terracotta"
        ? "text-terracotta-deep"
        : "text-ink";
  return (
    <div className="min-w-0 border-b border-line px-4 py-4 last:border-b-0 sm:border-b-0 sm:border-r sm:px-5 sm:py-4 sm:last:border-r-0">
      <p className={`text-[11px] font-semibold uppercase tracking-[0.1em] ${tone}`}>
        {label}
      </p>
      <div className="mt-1 flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
        <span className={`font-mono text-2xl font-medium leading-8 ${tone}`}>
          {value}
        </span>
        <span className="text-xs leading-5 text-stone">{note}</span>
      </div>
    </div>
  );
}

function StatusBadge({
  className,
  label,
}: {
  className: string;
  label: string;
}) {
  return (
    <span
      className={`inline-flex min-h-6 items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium leading-4 ${className}`}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}

function SectionHeading({
  children,
  eyebrow,
  id,
  title,
}: {
  children?: React.ReactNode;
  eyebrow: string;
  id: string;
  title: string;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-stone">
          {eyebrow}
        </p>
        <h2
          className="mt-1 font-serif text-[26px] font-semibold tracking-[-0.02em] text-ink"
          id={id}
        >
          {title}
        </h2>
      </div>
      {children}
    </div>
  );
}

function EmptyDocuments({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="rounded-lg border border-dashed border-line bg-paper px-5 py-10 text-center">
      <span className="mx-auto inline-flex size-11 items-center justify-center rounded-full border border-line bg-ivory text-stone">
        <FilePlus2 aria-hidden="true" size={20} strokeWidth={1.6} />
      </span>
      <h3 className="mt-4 font-serif text-xl font-medium text-ink">
        No documents in this vault yet
      </h3>
      <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted">
        Add a passport, licence, insurance policy, or another important record
        to start your renewal ledger.
      </p>
      <button
        className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-ink px-4 text-sm font-medium text-paper hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
        onClick={onAdd}
        type="button"
      >
        <Plus aria-hidden="true" size={16} />
        Add your first document
      </button>
    </div>
  );
}
