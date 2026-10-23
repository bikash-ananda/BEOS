"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { apiFetch, jsonBody } from "@/lib/api";

type ResetStep = "email" | "code" | "password";

export function ForgotPasswordForm() {
  const router = useRouter();
  const [step, setStep] = useState<ResetStep>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [resetToken, setResetToken] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [countdown, setCountdown] = useState(0);
  const [debugCode, setDebugCode] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setTimeout(() => setCountdown((value) => value - 1), 1_000);
    return () => clearTimeout(timer);
  }, [countdown]);

  const requestCode = async () => {
    if (!email.trim()) {
      setError("Enter your work email.");
      return;
    }

    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      const result = await apiFetch<{
        success: boolean;
        message: string;
        debugCode?: string;
      }>("/auth/otp/request", {
        method: "POST",
        ...jsonBody({
          destination: email.trim(),
          type: "EMAIL",
          purpose: "PASSWORD_RESET",
        }),
      });
      setStep("code");
      setCountdown(60);
      setNotice(
        "If an active account matches this email, check its inbox for a password reset code.",
      );
      setDebugCode(result.debugCode ?? null);
      if (result.debugCode) setCode(result.debugCode);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Could not request a reset code. Try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRequestCode = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await requestCode();
  };

  const handleVerifyCode = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(code)) {
      setError("Enter the six-digit code from your email.");
      return;
    }

    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      const result = await apiFetch<{ token: string; expiresAt: string }>(
        "/auth/otp/password-reset/verify",
        {
          method: "POST",
          ...jsonBody({ destination: email.trim(), otp: code }),
        },
      );
      setResetToken(result.token);
      setStep("password");
      setNotice("Email verified. Choose a new password of at least 12 characters.");
    } catch (verificationError) {
      setError(
        verificationError instanceof Error
          ? verificationError.message
          : "The code is invalid or expired. Request a new code.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSetPassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!resetToken) {
      setError("Verify your email code again before setting a new password.");
      setStep("code");
      return;
    }
    if (newPassword.length < 12) {
      setError("Use at least 12 characters for your new password.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }

    setError(null);
    setLoading(true);
    try {
      await apiFetch<void>("/auth/complete-password-reset", {
        method: "POST",
        ...jsonBody({ token: resetToken, password: newPassword }),
      });
      setResetToken(null);
      router.replace("/login?password=changed");
    } catch (resetError) {
      setError(
        resetError instanceof Error
          ? resetError.message
          : "Could not set the new password. Verify the code again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const changeEmail = () => {
    setStep("email");
    setCode("");
    setResetToken(null);
    setDebugCode(null);
    setCountdown(0);
    setNotice(null);
    setError(null);
  };

  return (
    <div className="auth-modern-wrapper">
      {error && (
        <div className="auth-alert is-error" role="alert">
          {error}
        </div>
      )}
      {notice && (
        <div className="auth-alert is-success" role="status">
          {notice}
        </div>
      )}
      {debugCode && (
        <div className="auth-realtime-hint">
          <span>Development-only verification code</span>
          <strong>{debugCode}</strong>
          <small>This code is shown only in local development.</small>
        </div>
      )}

      {step === "email" && (
        <form className="auth-form" onSubmit={handleRequestCode}>
          <div className="auth-field">
            <label htmlFor="reset-email">Work email</label>
            <input
              id="reset-email"
              type="email"
              placeholder="name@company.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              required
            />
          </div>
          <button className="btn-auth-primary" type="submit" disabled={loading}>
            {loading ? "Sending code…" : "Send reset code"}
          </button>
        </form>
      )}

      {step === "code" && (
        <form className="auth-form" onSubmit={handleVerifyCode}>
          <div className="auth-field">
            <label htmlFor="reset-code">Six-digit email code</label>
            <input
              id="reset-code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              maxLength={6}
              placeholder="123456"
              value={code}
              onChange={(event) =>
                setCode(event.target.value.replace(/\D/g, "").slice(0, 6))
              }
              required
            />
            <small className="field-hint">
              Enter the code sent to {email.trim()}.
            </small>
          </div>
          <button
            className="btn-auth-primary"
            type="submit"
            disabled={loading || code.length !== 6}
          >
            {loading ? "Verifying…" : "Verify code"}
          </button>
          <button
            className="btn-resend"
            type="button"
            disabled={loading || countdown > 0}
            onClick={requestCode}
          >
            {countdown > 0 ? "Resend in " + countdown + "s" : "Send a new code"}
          </button>
          <button className="btn-change-dest" type="button" onClick={changeEmail}>
            Change email address
          </button>
        </form>
      )}

      {step === "password" && (
        <form className="auth-form" onSubmit={handleSetPassword}>
          <div className="auth-field">
            <label htmlFor="new-password">New password</label>
            <input
              id="new-password"
              type="password"
              autoComplete="new-password"
              minLength={12}
              maxLength={128}
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              required
            />
          </div>
          <div className="auth-field">
            <label htmlFor="confirm-password">Confirm new password</label>
            <input
              id="confirm-password"
              type="password"
              autoComplete="new-password"
              minLength={12}
              maxLength={128}
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              required
            />
          </div>
          <button className="btn-auth-primary" type="submit" disabled={loading}>
            {loading ? "Saving password…" : "Set new password"}
          </button>
          <button className="btn-change-dest" type="button" onClick={changeEmail}>
            Start over with a new code
          </button>
        </form>
      )}

      <p className="form-help">
        <Link href="/login">Return to sign in</Link>
      </p>
    </div>
  );
}
