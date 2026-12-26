"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { PasswordField } from "@/components/password-field";
import { TextField } from "@/components/text-field";
import { postApi } from "@/lib/api";

const submitClass =
  "inline-flex min-h-11 w-full items-center justify-center rounded-md bg-ink px-4 text-sm font-medium text-paper transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold disabled:cursor-wait disabled:bg-muted";

export function RegistrationForm() {
  const router = useRouter();
  const [stage, setStage] = useState<"register" | "verify">("register");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");

    const formData = new FormData(event.currentTarget);
    const password = String(formData.get("password") ?? "");
    const passwordConfirmation = String(
      formData.get("password-confirmation") ?? "",
    );
    if (password !== passwordConfirmation) {
      setError("The passwords do not match.");
      return;
    }

    setSubmitting(true);
    const formEmail = String(formData.get("email") ?? "").trim();
    const payload: Record<string, unknown> = {
      name: String(formData.get("name") ?? "").trim(),
      email: formEmail,
      password,
    };
    const phone = String(formData.get("phone") ?? "").trim();
    if (phone) {
      payload.phone = phone;
    }

    try {
      await postApi("/api/auth/register/", payload);
      setEmail(formEmail);
      setStage("verify");
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "We could not create your account. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    setSubmitting(true);

    try {
      await postApi("/api/auth/verify-email/", { email, code });
      router.replace("/dashboard");
      router.refresh();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "We could not verify your email. Check the code and try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function resendCode() {
    setError("");
    setNotice("");
    setSubmitting(true);

    try {
      await postApi("/api/auth/resend-verification/", { email });
      setNotice("If the account still needs verification, a new code has been sent.");
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "We could not resend the code. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (stage === "verify") {
    return (
      <>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-terracotta-deep">
            One last step
          </p>
          <h1 className="mt-2 font-serif text-[28px] font-semibold leading-[34px] tracking-[-0.02em] text-ink">
            Verify your email.
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted">
            Enter the six-digit code we sent to{" "}
            <span className="font-medium text-ink">{email}</span>. It expires in
            10 minutes.
          </p>
        </div>

        <div className="my-5 border-t border-[#eae2d5]" />

        <form className="space-y-4" key="verify" onSubmit={handleVerify}>
          <TextField
            autoComplete="one-time-code"
            autoFocus
            id="verification-code"
            inputMode="numeric"
            label="Verification code"
            maxLength={6}
            minLength={6}
            onChange={(event) =>
              setCode(event.target.value.replace(/\D/g, "").slice(0, 6))
            }
            pattern="[0-9]{6}"
            placeholder="000000"
            required
            value={code}
          />

          {error && (
            <p
              className="rounded-md border border-terracotta bg-[#ffede7] px-3 py-2.5 text-sm leading-5 text-terracotta-deep"
              role="alert"
            >
              {error}
            </p>
          )}
          {notice && (
            <p className="text-sm leading-5 text-muted" role="status">
              {notice}
            </p>
          )}

          <button className={submitClass} disabled={submitting} type="submit">
            {submitting ? "Verifying…" : "Verify email"}
          </button>
        </form>

        <div className="mt-5 border-t border-[#eae2d5] pt-4 text-center text-sm text-stone">
          Didn&apos;t receive a code?{" "}
          <button
            className="font-medium text-ink underline decoration-gold underline-offset-4 hover:text-terracotta-deep disabled:cursor-wait disabled:opacity-60"
            disabled={submitting}
            onClick={resendCode}
            type="button"
          >
            Resend code
          </button>
        </div>
      </>
    );
  }

  return (
    <>
      <div>
        <h1 className="font-serif text-[28px] font-semibold leading-[34px] tracking-[-0.02em] text-ink">
          Create your account.
        </h1>
        <p className="mt-1 text-sm leading-5 text-muted">
          Keep your important dates in one calm place.
        </p>
      </div>

      <div className="my-4 border-t border-[#eae2d5]" />

      <form className="space-y-4" key="register" onSubmit={handleRegister}>
        <TextField
          autoComplete="name"
          id="name"
          label="Full name"
          maxLength={150}
          placeholder="Aarav Shrestha"
          required
        />
        <TextField
          autoComplete="email"
          id="email"
          label="Email"
          placeholder="aarav@yaadcha.com.np"
          required
          type="email"
        />
        <TextField
          autoComplete="tel"
          id="phone"
          label="Mobile number"
          hint="Optional · Nepal mobile number"
          inputMode="tel"
          placeholder="98XXXXXXXX"
          type="tel"
        />
        <PasswordField
          autoComplete="new-password"
          id="password"
          label="Password"
          minLength={8}
        />
        <PasswordField
          autoComplete="new-password"
          id="password-confirmation"
          label="Confirm password"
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
          {submitting ? "Creating account…" : "Create account"}
        </button>
      </form>

      <div className="mt-5 border-t border-[#eae2d5] pt-4 text-center text-sm">
        <span className="text-stone">Already have an account? </span>
        <Link
          className="font-medium text-ink underline decoration-gold underline-offset-4 hover:text-terracotta-deep"
          href="/login"
        >
          Sign in
        </Link>
      </div>
    </>
  );
}
