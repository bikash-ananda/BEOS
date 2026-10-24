import { AuthShell } from "@/components/auth/auth-shell";
import { SignupForm } from "@/components/auth/signup-form";

export default function SignupPage() {
  return (
    <AuthShell
      title="Create your BEOS account."
      intro="Verify your email and request workspace access. Every new account is reviewed by a Super Admin before sign-in is enabled."
    >
      <SignupForm />
    </AuthShell>
  );
}
