"use client";

import { useSearchParams } from "next/navigation";

import { PasswordResetForm } from "./password-reset-form";

export function PasswordResetPageClient() {
  const searchParams = useSearchParams();

  return (
    <PasswordResetForm
      token={searchParams.get("token") ?? ""}
      uid={searchParams.get("uid") ?? ""}
    />
  );
}
