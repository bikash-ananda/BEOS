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
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { apiFetch, jsonBody } from "@/lib/api";
import type { AuthUser } from "@/lib/types";

type AuthMode = "otp-login" | "password-login";

export function LoginForm() {
  const router = useRouter();
  const search = useSearchParams();
  const client = useQueryClient();

  const [mode, setMode] = useState<AuthMode>("otp-login");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Form states
  const [destination, setDestination] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [developmentCode, setDevelopmentCode] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(0);

  // Password login states
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  useEffect(() => {
    if (search.get("password") === "changed") {
      setMode("password-login");
      setSuccessMsg("Your password was changed. Sign in with your new password.");
    }
  }, [search]);

  // Cooldown countdown timer
  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => {
      setCountdown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  const handleSuccessfulAuth = (session: { user: AuthUser }) => {
    client.setQueryData(["session"], session);
    toast.success(`Welcome to BEOS, ${session.user.fullName}!`);
    const nextUrl = search.get("next")?.startsWith("/")
      ? search.get("next")!
      : "/dashboard";
    router.replace(nextUrl);
  };

  // 1. Send OTP for Login
  const handleRequestLoginOtp = async () => {
    if (!destination.trim()) {
      setError("Please enter your work email");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch<{
        success: boolean;
        message: string;
        debugCode?: string;
      }>("/auth/otp/request", {
        method: "POST",
        ...jsonBody({
          destination: destination.trim(),
          type: "EMAIL",
          purpose: "LOGIN",
        }),
      });

      setOtpSent(true);
      setCountdown(60);
      setSuccessMsg(res.message);
      setError(null);
      setOtpCode(res.debugCode ?? "");
      setDevelopmentCode(res.debugCode ?? null);
      toast.success(
        res.debugCode ? "Development code ready" : "Sign-in code sent",
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send OTP");
    } finally {
      setLoading(false);
    }
  };

  // 2. Verify OTP & Login
  const handleVerifyLoginOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpCode.trim() || otpCode.length !== 6) {
      setError("Please enter the 6-digit OTP code");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const session = await apiFetch<{ user: AuthUser }>("/auth/otp/login", {
        method: "POST",
        ...jsonBody({
          destination: destination.trim(),
          otp: otpCode.trim(),
        }),
      });
      handleSuccessfulAuth(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid or expired OTP");
    } finally {
      setLoading(false);
    }
  };

  const handleLoginOtpSubmit = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    if (!otpSent) {
      event.preventDefault();
      await handleRequestLoginOtp();
      return;
    }
    await handleVerifyLoginOtp(event);
  };

  // 3. Password Login
  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError("Enter both email and password");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const session = await apiFetch<{ user: AuthUser }>("/auth/login", {
        method: "POST",
        ...jsonBody({ email: email.trim(), password }),
      });
      handleSuccessfulAuth(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-modern-wrapper">
      {/* Mode Switcher Tabs */}
      <nav className="auth-mode-tabs" aria-label="Authentication method">
        <button
          type="button"
          className={`tab-btn ${mode === "otp-login" ? "active" : ""}`}
          aria-pressed={mode === "otp-login"}
          onClick={() => {
            setMode("otp-login");
            setError(null);
          }}
        >
          <Mail size={14} /> Email code
        </button>
        <button
          type="button"
          className={`tab-btn ${mode === "password-login" ? "active" : ""}`}
          aria-pressed={mode === "password-login"}
          onClick={() => {
            setMode("password-login");
            setError(null);
          }}
        >
          <KeyRound size={14} /> Password
        </button>
      </nav>
      <p className="auth-account-note">
        Employee access is invitation only. Contact your BEOS administrator if
        you need an account.
      </p>

      {mode === "otp-login" && (
        <>
          <ol className="auth-progress" aria-label="Sign-in steps">
            <li
              className={otpSent ? "is-complete" : "is-current"}
              aria-current={!otpSent ? "step" : undefined}
            >
              <span>1</span>
              <span>Email</span>
            </li>
            <li className="auth-progress-rule" aria-hidden="true" />
            <li
              className={otpSent ? "is-current" : ""}
              aria-current={otpSent ? "step" : undefined}
            >
              <span>2</span>
              <span>Verify</span>
            </li>
          </ol>
          <p className="auth-step-copy">
            {otpSent
              ? "Step 2 of 2 · Enter the code sent to your work email."
              : "Step 1 of 2 · Enter your work email to receive a sign-in code."}
          </p>
        </>
      )}

      {/* Error or Success notification */}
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
          <small>This code is shown only when SMTP is not configured locally.</small>
        </div>
      )}

      {/* Email-code login */}
      {mode === "otp-login" && (
        <form className="auth-form" onSubmit={handleLoginOtpSubmit}>
          <div className="auth-field">
            <label htmlFor="otp-destination">Email address</label>
            <div className="input-with-icon">
              <Mail size={16} className="input-icon" />
              <input
                id="otp-destination"
                type="email"
                placeholder="name@company.com"
                value={destination}
                disabled={otpSent}
                onChange={(e) => {
                  setDestination(e.target.value);
                  setError(null);
                }}
                autoComplete="email"
                required
              />
            </div>
            <small className="field-hint">
              We will email a one-time code to your registered account.
            </small>
          </div>

          {!otpSent ? (
            <button
              type="submit"
              className="btn-auth-primary"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin" size={16} /> Sending code…
                </>
              ) : (
                <>
                  <Sparkles size={16} /> Send code and continue
                </>
              )}
            </button>
          ) : (
            <>
              <div className="auth-field">
                <div className="field-header">
                  <label htmlFor="otp-code">Verification code</label>
                  <button
                    type="button"
                    className="btn-resend"
                    disabled={countdown > 0 || loading}
                    onClick={() => void handleRequestLoginOtp()}
                  >
                    {countdown > 0 ? (
                      <>
                        <Clock size={12} /> Resend in {countdown}s
                      </>
                    ) : (
                      <>
                        <RefreshCw size={12} /> Resend Code
                      </>
                    )}
                  </button>
                </div>
                <div className="input-with-icon">
                  <Lock size={16} className="input-icon" />
                  <input
                    id="otp-code"
                    type="text"
                    maxLength={6}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]{6}"
                    placeholder="123456"
                    value={otpCode}
                    onChange={(e) => {
                      setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6));
                      setError(null);
                    }}
                    autoFocus
                    required
                    aria-describedby="otp-code-hint"
                    className="otp-code-input"
                  />
                </div>
                <small id="otp-code-hint" className="field-hint">
                  Enter the six-digit code sent to {destination.trim()}.
                </small>
              </div>

              <button
                type="submit"
                className="btn-auth-primary"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Loader2 className="animate-spin" size={16} /> Verifying &amp; Entering…
                  </>
                ) : (
                  <>
                    <ShieldCheck size={16} /> Verify code and sign in
                  </>
                )}
              </button>

              <button
                type="button"
                className="btn-change-dest"
                onClick={() => {
                  setOtpSent(false);
                  setDevelopmentCode(null);
                  setOtpCode("");
                  setCountdown(0);
                  setSuccessMsg(null);
                  setError(null);
                }}
              >
                <ArrowLeft size={15} /> Back to email
              </button>
            </>
          )}
        </form>
      )}

      {/* MODE 2: PASSWORD LOGIN */}
      {mode === "password-login" && (
        <form
          className="auth-form"
          onSubmit={handlePasswordLogin}
          aria-label="Sign in with password"
        >
          <div className="auth-field">
            <label htmlFor="pwd-email">Work Email</label>
            <div className="input-with-icon">
              <Mail size={16} className="input-icon" />
              <input
                id="pwd-email"
                type="email"
                placeholder="name@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>
          </div>

          <div className="auth-field">
            <div className="field-header">
              <label htmlFor="pwd-pass">Password</label>
              <Link href="/forgot-password" className="forgot-link">
                Forgot password?
              </Link>
            </div>
            <div className="input-with-icon">
              <Lock size={16} className="input-icon" />
              <input
                id="pwd-pass"
                type="password"
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </div>
          </div>

          <button type="submit" className="btn-auth-primary" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="animate-spin" size={16} /> Authenticating…
              </>
            ) : (
              "Sign in"
            )}
          </button>
        </form>
      )}

    </div>
  );
}
