import { Suspense } from "react";

import { AuthShell } from "@/components/auth-shell";
import { PasswordResetPageClient } from "@/features/auth/password-reset-page-client";

export default function ResetPasswordPage() {
  return (
    <AuthShell>
      <Suspense
        fallback={
          <p className="text-sm leading-5 text-stone" role="status">
            Loading password reset…
          </p>
        }
      >
        <PasswordResetPageClient />
      </Suspense>
    </AuthShell>
  );
}
