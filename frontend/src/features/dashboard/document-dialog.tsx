"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { X } from "lucide-react";

import { deleteApi, patchApi, postApi } from "@/lib/api";
import type { DocumentType, UserDocument } from "./types";

interface DocumentDialogProps {
  documentRecord: UserDocument | null;
  documentTypes: DocumentType[];
  mode: "edit" | "renew";
  open: boolean;
  smsConsent: boolean;
  onClose: () => void;
  onSaved: () => void;
}

const inputClass =
  "min-h-11 w-full rounded-md border border-line bg-paper px-3 text-sm text-ink outline-none transition focus:border-ink focus:ring-2 focus:ring-gold/30";

export function DocumentDialog({
  documentRecord,
  documentTypes,
  mode,
  open,
  smsConsent,
  onClose,
  onSaved,
}: DocumentDialogProps) {
  const [dateMode, setDateMode] = useState<"ad" | "bs">("ad");
  const [channel, setChannel] = useState<UserDocument["channel"]>(
    documentRecord?.channel ?? "email",
  );
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const dialogRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    dialogRef.current?.focus();

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (event.key !== "Tab") {
        return;
      }

      const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable?.length) {
        event.preventDefault();
        dialogRef.current?.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      window.removeEventListener("keydown", closeOnEscape);
      previousFocus?.focus();
    };
  }, [onClose, open]);

  if (!open) {
    return null;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const dateValue = String(formData.get("expiry-date") ?? "").trim();
    const dateField = dateMode === "bs" ? "expiry_date_bs" : "expiry_date";
    const datePayload = { [dateField]: dateValue };

    try {
      if (documentRecord && mode === "renew") {
        await postApi(
          `/api/documents/${documentRecord.id}/mark_renewed/`,
          datePayload,
        );
      } else {
        const payload: Record<string, unknown> = { ...datePayload };
        if (!documentRecord || mode === "edit") {
          payload.document_type = Number(formData.get("document-type"));
          payload.nickname = String(formData.get("nickname") ?? "").trim();
          payload.channel = channel;
        }
        if (documentRecord) {
          await patchApi(`/api/documents/${documentRecord.id}/`, payload);
        } else {
          await postApi("/api/documents/", payload);
        }
      }
      onClose();
      onSaved();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "We could not save this document. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    if (
      !documentRecord ||
      !window.confirm(
        `Delete ${documentRecord.nickname || "this document"}? This cannot be undone.`,
      )
    ) {
      return;
    }

    setError("");
    setSubmitting(true);
    try {
      await deleteApi(`/api/documents/${documentRecord.id}/`);
      onClose();
      onSaved();
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "We could not delete this document. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  function updateChannel(value: string) {
    if (value === "email" || value === "sms" || value === "both") {
      setChannel(value);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/45 p-0 sm:items-center sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <section
        aria-labelledby="document-dialog-title"
        aria-modal="true"
        className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-xl border border-line bg-ivory p-5 shadow-[0_12px_32px_-8px_rgba(34,33,31,0.18)] sm:rounded-xl sm:p-7"
        ref={dialogRef}
        role="dialog"
        tabIndex={-1}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.12em] text-terracotta-deep">
              {documentRecord
                ? mode === "renew"
                  ? "Renewal update"
                  : "Document details"
                : "Your renewal ledger"}
            </p>
            <h2
              className="mt-2 font-serif text-2xl font-semibold tracking-[-0.02em] text-ink"
              id="document-dialog-title"
            >
              {documentRecord
                ? mode === "renew"
                  ? "Update expiry date"
                  : "Edit document"
                : "Add a document"}
            </h2>
            <p className="mt-1 text-sm leading-5 text-muted">
              {documentRecord
                ? mode === "renew"
                  ? `Enter the new expiry date for ${documentRecord.nickname || "this document"}.`
                  : "Update the saved details and reminder channel."
                : "Keep the next important date in one calm, reliable place."}
            </p>
          </div>
          <button
            aria-label="Close dialog"
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-md border border-line bg-paper text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
            onClick={onClose}
            type="button"
          >
            <X aria-hidden="true" size={18} />
          </button>
        </div>

        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          {(!documentRecord || mode === "edit") && (
            <>
              <label className="block space-y-1.5 text-sm font-medium text-ink" htmlFor="document-type">
                Document type
                <select
                  className={inputClass}
                  defaultValue={documentRecord?.document_type ?? ""}
                  id="document-type"
                  name="document-type"
                  required
                >
                  <option disabled value="">
                    Choose a document
                  </option>
                  {documentTypes.map((type) => (
                    <option key={type.id} value={type.id}>
                      {type.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1.5 text-sm font-medium text-ink" htmlFor="nickname">
                Name or nickname <span className="font-normal text-stone">(optional)</span>
                <input
                  autoComplete="off"
                  className={inputClass}
                  id="nickname"
                  maxLength={100}
                  name="nickname"
                  placeholder="e.g. Family car"
                  defaultValue={documentRecord?.nickname ?? ""}
                />
              </label>
            </>
          )}

          <fieldset>
            <legend className="mb-2 text-sm font-medium text-ink">
              Expiry date
            </legend>
            <div className="mb-2 inline-flex rounded-md border border-line bg-paper p-1">
              <button
                aria-pressed={dateMode === "ad"}
                className={`min-h-9 rounded px-3 text-xs font-medium ${dateMode === "ad" ? "bg-ink text-paper" : "text-muted hover:text-ink"}`}
                onClick={() => setDateMode("ad")}
                type="button"
              >
                Gregorian (AD)
              </button>
              <button
                aria-pressed={dateMode === "bs"}
                className={`min-h-9 rounded px-3 text-xs font-medium ${dateMode === "bs" ? "bg-ink text-paper" : "text-muted hover:text-ink"}`}
                onClick={() => setDateMode("bs")}
                type="button"
              >
                Bikram Sambat (BS)
              </button>
            </div>
            <input
              className={inputClass}
              defaultValue={
                dateMode === "bs"
                  ? documentRecord?.expiry_date_bs_display
                  : documentRecord?.expiry_date
              }
              key={`${documentRecord?.id ?? "new"}-${dateMode}`}
              name="expiry-date"
              placeholder={dateMode === "bs" ? "2083-09-23" : undefined}
              required
              type={dateMode === "bs" ? "text" : "date"}
            />
            <p className="mt-1.5 text-xs leading-5 text-stone">
              {dateMode === "bs"
                ? "Use the YYYY-MM-DD format, for example 2083-09-23."
                : "The date is stored in Gregorian format; you can also enter it in BS."}
            </p>
          </fieldset>

          {(!documentRecord || mode === "edit") && (
            <label className="block space-y-1.5 text-sm font-medium text-ink" htmlFor="reminder-channel">
              Reminder channel
              <select
                className={inputClass}
                id="reminder-channel"
                onChange={(event) => updateChannel(event.target.value)}
                value={channel}
              >
                <option value="email">Email</option>
                {smsConsent && (
                  <>
                    <option value="sms">SMS (demo mode)</option>
                    <option value="both">Email + SMS (demo mode)</option>
                  </>
                )}
              </select>
              {channel !== "email" && (
                <span className="block text-xs font-normal leading-5 text-terracotta-deep">
                  SMS is in demo mode and will not send a text message.
                </span>
              )}
              {!smsConsent && (
                <span className="block text-xs font-normal leading-5 text-stone">
                  Email reminders are available. SMS requires consent in account settings.
                </span>
              )}
            </label>
          )}

          {error && (
            <p
              className="rounded-md border border-terracotta bg-[#ffede7] px-3 py-2.5 text-sm leading-5 text-terracotta-deep"
              role="alert"
            >
              {error}
            </p>
          )}

          <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:justify-end">
            {documentRecord && mode === "edit" && (
              <button
                className="inline-flex min-h-11 items-center justify-center rounded-md border border-terracotta bg-paper px-4 text-sm font-medium text-terracotta-deep hover:bg-[#ffede7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold disabled:opacity-60 sm:mr-auto"
                disabled={submitting}
                onClick={() => void handleDelete()}
                type="button"
              >
                Delete document
              </button>
            )}
            <button
              className="inline-flex min-h-11 items-center justify-center rounded-md border border-line bg-paper px-4 text-sm font-medium text-ink hover:bg-beige focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
              onClick={onClose}
              type="button"
            >
              Cancel
            </button>
            <button
              className="inline-flex min-h-11 items-center justify-center rounded-md bg-ink px-5 text-sm font-medium text-paper hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold disabled:cursor-wait disabled:opacity-60"
              disabled={submitting || (!documentRecord && documentTypes.length === 0)}
              type="submit"
            >
              {submitting
                ? "Saving…"
                : documentRecord
                  ? mode === "renew"
                    ? "Save new date"
                    : "Save changes"
                  : "Add document"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
