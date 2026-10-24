import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";

export default function LoginPage() {
  if (
    process.env.NODE_ENV === "development" &&
    process.env.NEXT_PUBLIC_DEV_AUTH_BYPASS === "true"
  ) {
    redirect("/dashboard");
  }

  return (
    <AuthShell
      title="Welcome to BEOS."
      intro="Secure access for your team. Employees sign in with a password; the Super Admin verifies with an email code."
    >
      <Suspense fallback={<p>Preparing sign in…</p>}>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
