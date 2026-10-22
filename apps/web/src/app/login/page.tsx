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
      intro="Sign in with your employee account to continue to your workspace."
    >
      <Suspense fallback={<p>Preparing sign in…</p>}>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
