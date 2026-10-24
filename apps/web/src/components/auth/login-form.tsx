"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
  UserRoundPlus,
} from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { apiFetch, jsonBody } from "@/lib/api";
import type { AuthUser } from "@/lib/types";

const SUPER_ADMIN_EMAIL = "bikashengineering100@gmail.com";

export function LoginForm() {
  const router = useRouter();
  const search = useSearchParams();
  const client = useQueryClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [developmentCode, setDevelopmentCode] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const isSuperAdmin = email.trim().toLowerCase() === SUPER_ADMIN_EMAIL;

  useEffect(() => {
    if (search.get("password") === "changed") {
      setSuccessMsg(
        "Your password was changed. Sign in with your new password.",
      );
    }
  }, [search]);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => setCountdown((value) => value - 1), 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  function handleSuccessfulAuth(session: { user: AuthUser }) {
    client.setQueryData(["session"], session);
    toast.success(`Welcome to BEOS, ${session.user.fullName}!`);
    const requestedNext = search.get("next");
    let nextUrl = "/dashboard";
    if (requestedNext?.startsWith("/") && !requestedNext.startsWith("//")) {
      const candidate = new URL(requestedNext, window.location.origin);
      if (candidate.origin === window.location.origin) {
        nextUrl = `${candidate.pathname}${candidate.search}${candidate.hash}`;
      }
    }
    router.replace(nextUrl);
  }

  async function requestAdminCode() {
    setError(null);
    setLoading(true);
    try {
      const result = await apiFetch<{
        message: string;
        debugCode?: string;
      }>("/auth/otp/request", {
        method: "POST",
        ...jsonBody({
          destination: email.trim(),
          type: "EMAIL",
          purpose: "LOGIN",
        }),
      });
      setOtpSent(true);
      setOtpCode("");
      setDevelopmentCode(result.debugCode ?? null);
      setCountdown(60);
      setSuccessMsg(result.message);
      toast.success(
        result.debugCode
          ? "Development verification code ready"
          : "Sign-in code sent",
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not send code");
    } finally {
      setLoading(false);
    }
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (isSuperAdmin) {
        if (!otpSent) {
          setLoading(false);
          await requestAdminCode();
          return;
        }
        const session = await apiFetch<{ user: AuthUser }>("/auth/otp/login", {
          method: "POST",
          ...jsonBody({ destination: email.trim(), otp: otpCode.trim() }),
        });
        handleSuccessfulAuth(session);
        return;
      }

      const session = await apiFetch<{ user: AuthUser }>("/auth/login", {
        method: "POST",
        ...jsonBody({ email: email.trim(), password }),
      });
      handleSuccessfulAuth(session);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Sign in failed");
    } finally {
      setLoading(false);
    }
  }

  function changeEmail() {
    setOtpSent(false);
    setOtpCode("");
    setDevelopmentCode(null);
    setCountdown(0);
    setSuccessMsg(null);
    setError(null);
  }

  return (
    <div className="auth-modern-wrapper">
      <div className="auth-security-banner">
        <span className="auth-security-icon">
          {isSuperAdmin ? <ShieldCheck size={18} /> : <KeyRound size={18} />}
        </span>
        <div>
          <strong>
            {isSuperAdmin
              ? "Super Admin · secure email verification"
              : "Employee · password sign-in"}
          </strong>
          <span>
            {isSuperAdmin
              ? "A one-time code is required. Password sign-in is disabled."
              : "Your account must be approved before you can access BEOS."}
          </span>
        </div>
      </div>

      {error && (
        <div className="auth-alert is-error" role="alert">
          {error}
        </div>
      )}
      {successMsg && (
        <div className="auth-alert is-success" role="status">
          <CheckCircle2 size={16} /> {successMsg}
        </div>
      )}
      {developmentCode && (
        <div className="auth-realtime-hint">
          <span>Development-only verification code</span>
          <strong>{developmentCode}</strong>
          <small>This is shown only when SMTP is not configured locally.</small>
        </div>
      )}

      <form className="auth-form" onSubmit={submit}>
        <div className="auth-field">
          <label htmlFor="login-email">Email address</label>
          <div className="input-with-icon">
            <Mail size={16} className="input-icon" />
            <input
              id="login-email"
              type="email"
              placeholder="name@company.com"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                changeEmail();
                setPassword("");
              }}
              disabled={otpSent}
              autoComplete="username"
              autoFocus
              required
            />
          </div>
        </div>

        {isSuperAdmin ? (
          otpSent ? (
            <>
              <ol className="auth-progress" aria-label="Administrator sign-in">
                <li className="is-complete">
                  <span>1</span>
                  <span>Email</span>
                </li>
                <li className="auth-progress-rule" aria-hidden="true" />
                <li className="is-current" aria-current="step">
                  <span>2</span>
                  <span>Verify</span>
                </li>
              </ol>
              <div className="auth-field">
                <div className="field-header">
                  <label htmlFor="admin-otp">6-digit verification code</label>
                  <button
                    type="button"
                    className="btn-resend"
                    disabled={countdown > 0 || loading}
                    onClick={() => void requestAdminCode()}
                  >
                    {countdown > 0 ? (
                      <>
                        <Clock size={12} /> Resend in {countdown}s
                      </>
                    ) : (
                      <>
                        <RefreshCw size={12} /> Resend code
                      </>
                    )}
                  </button>
                </div>
                <div className="input-with-icon">
                  <Lock size={16} className="input-icon" />
                  <input
                    id="admin-otp"
                    type="text"
                    className="otp-code-input"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    placeholder="Enter code from email"
                    value={otpCode}
                    onChange={(event) =>
                      setOtpCode(
                        event.target.value.replace(/\D/g, "").slice(0, 6),
                      )
                    }
                    autoFocus
                    required
                  />
                </div>
                <small className="field-hint">
                  The code expires in five minutes. Check your inbox and spam
                  folder.
                </small>
              </div>
              <button
                type="submit"
                className="btn-auth-primary"
                disabled={loading || otpCode.length !== 6}
              >
                {loading ? (
                  <>
                    <Loader2 className="animate-spin" size={16} /> Verifying…
                  </>
                ) : (
                  <>
                    <ShieldCheck size={16} /> Verify and sign in
                  </>
                )}
              </button>
              <button
                type="button"
                className="btn-change-dest"
                onClick={changeEmail}
              >
                <ArrowLeft size={15} /> Use a different email
              </button>
            </>
          ) : (
            <button
              type="submit"
              className="btn-auth-primary"
              disabled={loading || !email.trim()}
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin" size={16} /> Sending code…
                </>
              ) : (
                <>
                  <Mail size={16} /> Email me a sign-in code
                </>
              )}
            </button>
          )
        ) : (
          <>
            <div className="auth-field">
              <div className="field-header">
                <label htmlFor="login-password">Password</label>
                <Link href="/forgot-password" className="forgot-link">
                  Forgot password?
                </Link>
              </div>
              <div className="input-with-icon">
                <Lock size={16} className="input-icon" />
                <input
                  id="login-password"
                  type="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
                  required
                />
              </div>
            </div>
            <button
              type="submit"
              className="btn-auth-primary"
              disabled={loading || !email.trim() || !password}
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin" size={16} /> Signing in…
                </>
              ) : (
                <>
                  <KeyRound size={16} /> Sign in securely
                </>
              )}
            </button>
          </>
        )}
      </form>

      {!isSuperAdmin && (
        <p className="auth-signup-prompt">
          New to BEOS?{" "}
          <Link href="/signup">
            <UserRoundPlus size={15} /> Create an account
          </Link>
          <span> · Approval is required before sign-in.</span>
        </p>
      )}
    </div>
  );
}
