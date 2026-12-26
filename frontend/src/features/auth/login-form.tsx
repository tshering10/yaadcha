"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { PasswordField } from "@/components/password-field";
import { TextField } from "@/components/text-field";
import { postApi } from "@/lib/api";

const submitClass =
  "inline-flex min-h-11 w-full items-center justify-center rounded-md bg-ink px-4 text-sm font-medium text-paper transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold disabled:cursor-wait disabled:bg-muted";

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    const formData = new FormData(event.currentTarget);

    try {
      await postApi("/api/auth/login/", {
        email: String(formData.get("email") ?? "").trim(),
        password: String(formData.get("password") ?? ""),
      });
      router.replace("/dashboard");
      router.refresh();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "We could not sign you in. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <div>
        <h1 className="font-serif text-[28px] font-semibold leading-[34px] tracking-[-0.02em] text-ink">
          Welcome back.
        </h1>
        <p className="mt-1 text-sm leading-5 text-muted">
          Your important dates are waiting for you.
        </p>
      </div>

      <div className="my-4 border-t border-[#eae2d5]" />

      <form className="space-y-4" onSubmit={handleSubmit}>
        <TextField
          autoComplete="email"
          id="email"
          label="Email"
          name="email"
          placeholder="aarav@yaadcha.com.np"
          required
          type="email"
        />

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-3">
            <label
              className="text-sm font-medium text-ink"
              htmlFor="password"
            >
              Password
            </label>
            <Link
              className="text-xs font-medium text-terracotta-deep underline decoration-transparent underline-offset-4 hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
              href="/reset-password"
            >
              Forgot password?
            </Link>
          </div>
          <PasswordField
            autoComplete="current-password"
            id="password"
            label=""
          />
        </div>

        {error && (
          <p
            className="rounded-md border border-terracotta bg-[#ffede7] px-3 py-2.5 text-sm leading-5 text-terracotta-deep"
            role="alert"
          >
            {error}
          </p>
        )}

        <button className={submitClass} disabled={submitting} type="submit">
          {submitting ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <div className="mt-5 border-t border-[#eae2d5] pt-4 text-center text-sm">
        <span className="text-stone">New to YaadCha? </span>
        <Link
          className="font-medium text-ink underline decoration-gold underline-offset-4 hover:text-terracotta-deep"
          href="/register"
        >
          Create an account
        </Link>
      </div>
    </>
  );
}
