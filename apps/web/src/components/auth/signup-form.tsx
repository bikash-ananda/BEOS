"use client";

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
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { apiFetch, jsonBody } from "@/lib/api";

type SignupStep = "details" | "verify" | "pending";

export function SignupForm() {
  const [step, setStep] = useState<SignupStep>("details");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [developmentCode, setDevelopmentCode] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => setCountdown((value) => value - 1), 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  async function requestCode(event?: FormEvent) {
    event?.preventDefault();
    setError(null);
    if (fullName.trim().length < 2) {
      setError("Enter your full name.");
      return;
    }
    if (password.length < 12 || password.length > 128) {
      setError("Choose a password between 12 and 128 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }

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
          purpose: "SIGNUP",
        }),
      });
      setDevelopmentCode(result.debugCode ?? null);
      setMessage(result.message);
      setStep("verify");
      setCountdown(60);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not request a code",
      );
    } finally {
      setLoading(false);
    }
  }

  async function completeSignup(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (!/^\d{6}$/.test(otp)) {
      setError("Enter the six-digit code sent to your email.");
      return;
    }
    setLoading(true);
    try {
      const result = await apiFetch<{ message: string }>(
        "/auth/signup/verify",
        {
          method: "POST",
          ...jsonBody({
            email: email.trim(),
            fullName: fullName.trim(),
            password,
            otp,
          }),
        },
      );
      setMessage(result.message);
      setStep("pending");
      setPassword("");
      setConfirmPassword("");
      setOtp("");
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "The code is invalid or expired. Request a new one.",
      );
    } finally {
      setLoading(false);
    }
  }

  function goBack() {
    setStep("details");
    setOtp("");
    setDevelopmentCode(null);
    setMessage(null);
    setError(null);
  }

  return (
    <div className="auth-modern-wrapper signup-flow">
      <ol className="auth-progress" aria-label="Registration steps">
        <li className={step === "details" ? "is-current" : "is-complete"}>
          <span>1</span>
          <span>Your details</span>
        </li>
        <li className="auth-progress-rule" aria-hidden="true" />
        <li
          className={
            step === "verify"
              ? "is-current"
              : step === "pending"
                ? "is-complete"
                : ""
          }
        >
          <span>2</span>
          <span>Verify email</span>
        </li>
        <li className="auth-progress-rule" aria-hidden="true" />
        <li className={step === "pending" ? "is-current" : ""}>
          <span>3</span>
          <span>Approval</span>
        </li>
      </ol>

      {error && (
        <div className="auth-alert is-error" role="alert">
          {error}
        </div>
      )}
      {message && step !== "pending" && (
        <div className="auth-alert is-success" role="status">
          <CheckCircle2 size={16} /> {message}
        </div>
      )}
      {developmentCode && step === "verify" && (
        <div className="auth-realtime-hint">
          <span>Development-only verification code</span>
          <strong>{developmentCode}</strong>
          <small>Visible only when SMTP is not configured locally.</small>
        </div>
      )}

      {step === "details" && (
        <>
          <p className="auth-step-copy">
            Create your account and verify your email. A Super Admin must
            approve your registration before you can sign in.
          </p>
          <form
            className="auth-form"
            onSubmit={(event) => void requestCode(event)}
          >
            <div className="auth-field">
              <label htmlFor="signup-name">Full name</label>
              <div className="input-with-icon">
                <UserRound size={16} className="input-icon" />
                <input
                  id="signup-name"
                  type="text"
                  autoComplete="name"
                  minLength={2}
                  maxLength={120}
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  required
                />
              </div>
            </div>
            <div className="auth-field">
              <label htmlFor="signup-email">Work email</label>
              <div className="input-with-icon">
                <Mail size={16} className="input-icon" />
                <input
                  id="signup-email"
                  type="email"
                  autoComplete="email"
                  maxLength={254}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </div>
            </div>
            <div className="auth-field">
              <label htmlFor="signup-password">Password</label>
              <div className="input-with-icon">
                <Lock size={16} className="input-icon" />
                <input
                  id="signup-password"
                  type="password"
                  autoComplete="new-password"
                  minLength={12}
                  maxLength={128}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
              </div>
              <small className="field-hint">Use at least 12 characters.</small>
            </div>
            <div className="auth-field">
              <label htmlFor="signup-confirm-password">Confirm password</label>
              <div className="input-with-icon">
                <KeyRound size={16} className="input-icon" />
                <input
                  id="signup-confirm-password"
                  type="password"
                  autoComplete="new-password"
                  minLength={12}
                  maxLength={128}
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  required
                />
              </div>
            </div>
            <button
              type="submit"
              className="btn-auth-primary"
              disabled={loading || !email.trim()}
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin" size={16} /> Sending
                  verification code…
                </>
              ) : (
                <>
                  <Mail size={16} /> Verify email to continue
                </>
              )}
            </button>
          </form>
        </>
      )}

      {step === "verify" && (
        <form className="auth-form" onSubmit={completeSignup}>
          <p className="auth-step-copy">
            Enter the code sent to <strong>{email.trim()}</strong>. Your
            password is not sent by email.
          </p>
          <div className="auth-field">
            <div className="field-header">
              <label htmlFor="signup-otp">Email verification code</label>
              <button
                type="button"
                className="btn-resend"
                disabled={countdown > 0 || loading}
                onClick={() => {
                  void requestCode();
                }}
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
                id="signup-otp"
                type="text"
                className="otp-code-input"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                value={otp}
                onChange={(event) =>
                  setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))
                }
                autoFocus
                required
              />
            </div>
            <small className="field-hint">
              This code expires in five minutes. Check your spam folder if
              needed.
            </small>
          </div>
          <button
            type="submit"
            className="btn-auth-primary"
            disabled={loading || otp.length !== 6}
          >
            {loading ? (
              <>
                <Loader2 className="animate-spin" size={16} /> Verifying…
              </>
            ) : (
              <>
                <ShieldCheck size={16} /> Verify email and request access
              </>
            )}
          </button>
          <button type="button" className="btn-change-dest" onClick={goBack}>
            <ArrowLeft size={15} /> Back to details
          </button>
        </form>
      )}

      {step === "pending" && (
        <section className="signup-pending" role="status" aria-live="polite">
          <span className="signup-pending-icon">
            <Clock size={24} />
          </span>
          <h2>Registration awaiting approval</h2>
          <p>{message}</p>
          <p>
            A Super Admin will review your verified registration and assign
            access. You will be able to sign in with your password once
            approved.
          </p>
          <Link href="/login" className="btn-auth-primary signup-return-link">
            Return to sign in
          </Link>
        </section>
      )}

      {step !== "pending" && (
        <p className="auth-signup-prompt">
          Already have an account? <Link href="/login">Sign in</Link>
        </p>
      )}
    </div>
  );
}
