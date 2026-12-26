"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

import { PasswordField } from "@/components/password-field";
import { TextField } from "@/components/text-field";
import { postApi } from "@/lib/api";

const submitClass =
  "inline-flex min-h-11 w-full items-center justify-center rounded-md bg-ink px-4 text-sm font-medium text-paper transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold disabled:cursor-wait disabled:bg-muted";

type PasswordResetFormProps = {
  uid: string;
  token: string;
};

export function PasswordResetForm({ uid, token }: PasswordResetFormProps) {
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [completed, setCompleted] = useState(false);

  async function handleRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setSubmitting(true);
    const formData = new FormData(event.currentTarget);

    try {
      const response = await postApi("/api/auth/password-reset/", {
        email: String(formData.get("email") ?? "").trim(),
      });
      setMessage(
        typeof response.detail === "string"
          ? response.detail
          : "If an account exists for that email, a reset link has been sent.",
      );
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "We could not request a reset link. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    const formData = new FormData(event.currentTarget);
    const newPassword = String(formData.get("password") ?? "");
    const passwordConfirmation = String(
      formData.get("password-confirmation") ?? "",
    );

    if (newPassword !== passwordConfirmation) {
      setError("The passwords do not match.");
      setSubmitting(false);
      return;
    }

    try {
      await postApi("/api/auth/password-reset-confirm/", {
        uid,
        token,
        new_password: newPassword,
      });
      setCompleted(true);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "We could not reset your password. Request a new link and try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (completed) {
    return (
      <div>
        <h1 className="font-serif text-[28px] font-semibold leading-[34px] tracking-[-0.02em] text-ink">
          Password updated.
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          Your password has been reset. You can sign in with the new one.
        </p>
        <Link className={`${submitClass} mt-6`} href="/login">
          Go to sign in
        </Link>
      </div>
    );
  }

  const hasIncompleteLink = Boolean(uid) !== Boolean(token);

  if (uid && token) {
    return (
      <>
        <h1 className="font-serif text-[28px] font-semibold leading-[34px] tracking-[-0.02em] text-ink">
          Choose a new password.
        </h1>
        <p className="mt-1 text-sm leading-5 text-muted">
          Make it strong and keep it somewhere safe.
        </p>
        <div className="my-4 border-t border-[#eae2d5]" />
        <form className="space-y-4" onSubmit={handleConfirm}>
          <PasswordField
            autoComplete="new-password"
            id="password"
            label="New password"
            minLength={8}
          />
          <PasswordField
            autoComplete="new-password"
            id="password-confirmation"
            label="Confirm new password"
            minLength={8}
          />
          {error && (
            <p
              className="rounded-md border border-terracotta bg-[#ffede7] px-3 py-2.5 text-sm leading-5 text-terracotta-deep"
              role="alert"
            >
              {error}
            </p>
          )}
          <button className={submitClass} disabled={submitting} type="submit">
            {submitting ? "Updating password…" : "Reset password"}
          </button>
        </form>
      </>
    );
  }

  return (
    <>
      <h1 className="font-serif text-[28px] font-semibold leading-[34px] tracking-[-0.02em] text-ink">
        Reset your password.
      </h1>
      <p className="mt-1 text-sm leading-5 text-muted">
        We&apos;ll email you a link if an account matches.
      </p>
      <div className="my-4 border-t border-[#eae2d5]" />
      {hasIncompleteLink && (
        <p
          className="mb-4 rounded-md border border-terracotta bg-[#ffede7] px-3 py-2.5 text-sm leading-5 text-terracotta-deep"
          role="alert"
        >
          This reset link is incomplete. Request a new one below.
        </p>
      )}
      <form className="space-y-4" onSubmit={handleRequest}>
        <TextField
          autoComplete="email"
          id="email"
          label="Email"
          placeholder="aarav@yaadcha.com.np"
          required
          type="email"
        />
        {error && (
          <p
            className="rounded-md border border-terracotta bg-[#ffede7] px-3 py-2.5 text-sm leading-5 text-terracotta-deep"
            role="alert"
          >
            {error}
          </p>
        )}
        {message && (
          <p className="text-sm leading-5 text-muted" role="status">
            {message}
          </p>
        )}
        <button className={submitClass} disabled={submitting} type="submit">
          {submitting ? "Sending…" : "Send reset link"}
        </button>
      </form>
      <div className="mt-5 border-t border-[#eae2d5] pt-4 text-center text-sm">
        <Link
          className="font-medium text-ink underline decoration-gold underline-offset-4 hover:text-terracotta-deep"
          href="/login"
        >
          Back to sign in
        </Link>
      </div>
    </>
  );
}
