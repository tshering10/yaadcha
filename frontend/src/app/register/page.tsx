import { AuthShell } from "@/components/auth-shell";
import { RegistrationForm } from "@/features/auth/registration-form";

export default function RegisterPage() {
  return (
    <AuthShell>
      <RegistrationForm />
    </AuthShell>
  );
}
