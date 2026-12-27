"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

import { deleteApi, patchApi } from "@/lib/api";
import type { CurrentUser } from "./types";

interface AccountSettingsProps {
  user: CurrentUser;
  onUpdated: () => void;
}

const inputClass =
  "min-h-11 w-full rounded-md border border-line bg-paper px-3 text-sm text-ink outline-none focus:border-ink focus:ring-2 focus:ring-gold/30";

export function AccountSettings({ user, onUpdated }: AccountSettingsProps) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    setSaving(true);
    const formData = new FormData(event.currentTarget);

    try {
      await patchApi<CurrentUser>("/api/users/me/", {
        name: String(formData.get("name") ?? "").trim(),
        phone: String(formData.get("phone") ?? "").trim(),
        district: String(formData.get("district") ?? "").trim(),
        consent: formData.get("consent") === "on",
      });
      setNotice("Your account settings have been saved.");
      onUpdated();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "We could not save your settings. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteAccount() {
    const confirmation = window.prompt(
      `This permanently deletes your account and documents. Type DELETE to confirm.`,
    );
    if (confirmation !== "DELETE") {
      return;
    }

    setDeleteError("");
    setDeleting(true);
    try {
      await deleteApi("/api/users/me/");
      router.replace("/");
      router.refresh();
    } catch (deleteError) {
      setDeleteError(
        deleteError instanceof Error
          ? deleteError.message
          : "We could not delete your account. Please try again.",
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="mt-6 space-y-5">
      <form
        className="rounded-lg border border-line bg-paper p-4 sm:p-6"
        onSubmit={saveProfile}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1.5 text-sm font-medium text-ink">
            Full name
            <input
              autoComplete="name"
              className={inputClass}
              defaultValue={user.name}
              maxLength={150}
              name="name"
              required
            />
          </label>
          <label className="space-y-1.5 text-sm font-medium text-ink">
            Email
            <input
              className={`${inputClass} cursor-not-allowed bg-[#f4f0ec]`}
              readOnly
              value={user.email}
            />
          </label>
          <label className="space-y-1.5 text-sm font-medium text-ink">
            Mobile number
            <input
              autoComplete="tel"
              className={inputClass}
              defaultValue={user.phone}
              inputMode="tel"
              maxLength={30}
              name="phone"
              placeholder="98XXXXXXXX"
              type="tel"
            />
          </label>
          <label className="space-y-1.5 text-sm font-medium text-ink">
            District
            <input
              autoComplete="address-level2"
              className={inputClass}
              defaultValue={user.district}
              maxLength={100}
              name="district"
              placeholder="Kathmandu"
            />
          </label>
        </div>

        <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-md border border-line bg-ivory p-3.5">
          <input
            className="mt-0.5 size-4 accent-[#22211f]"
            defaultChecked={user.consent}
            name="consent"
            type="checkbox"
          />
          <span>
            <span className="block text-sm font-medium text-ink">
              I consent to SMS reminders
            </span>
            <span className="mt-1 block text-xs leading-5 text-stone">
              SMS is currently demo-only; enabling consent does not send texts.
            </span>
          </span>
        </label>

        {error && (
          <p
            className="mt-4 rounded-md border border-terracotta bg-[#ffede7] px-3 py-2.5 text-sm text-terracotta-deep"
            role="alert"
          >
            {error}
          </p>
        )}
        {notice && (
          <p className="mt-4 text-sm text-muted" role="status">
            {notice}
          </p>
        )}

        <div className="mt-5 flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs leading-5 text-stone">
            SMS delivery is not active. Your email reminders continue as usual.
          </p>
          <button
            className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-md bg-ink px-5 text-sm font-medium text-paper hover:bg-muted disabled:cursor-wait disabled:opacity-60"
            disabled={saving}
            type="submit"
          >
            {saving ? "Saving…" : "Save settings"}
          </button>
        </div>
      </form>

      <section className="rounded-lg border border-terracotta/60 bg-paper p-4 sm:p-6">
        <h2 className="font-serif text-xl font-semibold text-terracotta-deep">
          Delete account
        </h2>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-muted">
          Permanently delete your account and all associated documents. This
          action cannot be undone.
        </p>
        {deleteError && (
          <p className="mt-3 text-sm text-terracotta-deep" role="alert">
            {deleteError}
          </p>
        )}
        <button
          className="mt-4 inline-flex min-h-11 items-center justify-center rounded-md border border-terracotta bg-paper px-4 text-sm font-medium text-terracotta-deep hover:bg-[#ffede7] disabled:cursor-wait disabled:opacity-60"
          disabled={deleting}
          onClick={() => void deleteAccount()}
          type="button"
        >
          {deleting ? "Deleting account…" : "Delete my account"}
        </button>
      </section>
    </div>
  );
}
