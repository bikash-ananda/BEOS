import { AuthShell } from "@/components/auth/auth-shell";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Reset your password."
      intro="Verify your work email with a one-time code, then choose a new password."
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
