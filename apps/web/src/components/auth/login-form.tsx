"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  Clock,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  User,
} from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { apiFetch, jsonBody } from "@/lib/api";
import type { AuthUser } from "@/lib/types";

type AuthMode = "otp-login" | "password-login" | "signup";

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

  // Signup states
  const [signupName, setSignupName] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [signupPasswordConfirmation, setSignupPasswordConfirmation] = useState("");
  const [signupOtp, setSignupOtp] = useState("");
  const [signupOtpSent, setSignupOtpSent] = useState(false);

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
    toast.success(`Welcome to Mitra, ${session.user.fullName}!`);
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
      if (res.debugCode) {
        setDevelopmentCode(res.debugCode);
        setOtpCode(res.debugCode);
      } else {
        setDevelopmentCode(null);
      }
      toast.success(res.debugCode ? "Development code ready" : "Sign-in code sent");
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

  // 4. Send OTP for Signup
  const handleRequestSignupOtp = async () => {
    if (!signupEmail.trim() || !signupName.trim() || !signupPassword) {
      setError("Please fill out your full name, email, and password first");
      return;
    }
    if (signupPassword.length < 8) {
      setError("Password must be at least 8 characters long");
      return;
    }
    if (signupPassword !== signupPasswordConfirmation) {
      setError("Passwords do not match");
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
          destination: signupEmail.trim(),
          type: "EMAIL",
          purpose: "SIGNUP",
        }),
      });

      setSignupOtpSent(true);
      setCountdown(60);
      setSuccessMsg(res.message);
      if (res.debugCode) {
        setDevelopmentCode(res.debugCode);
        setSignupOtp(res.debugCode);
      } else {
        setDevelopmentCode(null);
      }
      toast.success(res.debugCode ? "Development code ready" : "Verification code sent");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send code");
    } finally {
      setLoading(false);
    }
  };

  // 5. Complete Signup
  const handleCompleteSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signupOtp.trim() || signupOtp.length !== 6) {
      setError("Please enter the 6-digit verification code");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const session = await apiFetch<{ user: AuthUser }>("/auth/otp/signup", {
        method: "POST",
        ...jsonBody({
          fullName: signupName.trim(),
          email: signupEmail.trim(),
          password: signupPassword,
          otp: signupOtp.trim(),
        }),
      });
      handleSuccessfulAuth(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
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
          onClick={() => {
            setMode("password-login");
            setError(null);
          }}
        >
          <KeyRound size={14} /> Password
        </button>
        <button
          type="button"
          className={`tab-btn ${mode === "signup" ? "active" : ""}`}
          onClick={() => {
            setMode("signup");
            setError(null);
          }}
        >
          <User size={14} /> Create Account
        </button>
      </nav>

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
        <form className="auth-form" onSubmit={handleVerifyLoginOtp}>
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
                onChange={(e) => setDestination(e.target.value)}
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
              type="button"
              className="btn-auth-primary"
              onClick={handleRequestLoginOtp}
              disabled={loading || !destination.trim()}
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin" size={16} /> Sending code…
                </>
              ) : (
                <>
                  <Sparkles size={16} /> Send sign-in code
                </>
              )}
            </button>
          ) : (
            <>
              <div className="auth-field">
                <div className="field-header">
                  <label htmlFor="otp-code">Enter 6-Digit Code</label>
                  <button
                    type="button"
                    className="btn-resend"
                    disabled={countdown > 0 || loading}
                    onClick={handleRequestLoginOtp}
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
                    placeholder="123456"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                    autoFocus
                    required
                    className="otp-code-input"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="btn-auth-primary"
                disabled={loading || otpCode.length !== 6}
              >
                {loading ? (
                  <>
                    <Loader2 className="animate-spin" size={16} /> Verifying &amp; Entering…
                  </>
                ) : (
                  <>
                    <ShieldCheck size={16} /> Verify &amp; Enter Workspace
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
                  setSuccessMsg(null);
                }}
              >
                Change email address
              </button>
            </>
          )}
        </form>
      )}

      {/* MODE 2: PASSWORD LOGIN */}
      {mode === "password-login" && (
        <form className="auth-form" onSubmit={handlePasswordLogin}>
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
              <Link href="/reset-password" className="forgot-link">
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
              "Sign In to Mitra"
            )}
          </button>
        </form>
      )}

      {/* MODE 3: HIGH-SECURITY SIGNUP */}
      {mode === "signup" && (
        <form className="auth-form" onSubmit={handleCompleteSignup}>
          <div className="auth-field">
            <label htmlFor="signup-name">Full Name</label>
            <div className="input-with-icon">
              <User size={16} className="input-icon" />
              <input
                id="signup-name"
                type="text"
                placeholder="e.g. Alex Sharma"
                value={signupName}
                disabled={signupOtpSent}
                onChange={(e) => setSignupName(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="auth-field">
            <label htmlFor="signup-email">Work Email Address</label>
            <div className="input-with-icon">
              <Mail size={16} className="input-icon" />
              <input
                id="signup-email"
                type="email"
                placeholder="name@company.com"
                value={signupEmail}
                disabled={signupOtpSent}
                onChange={(e) => setSignupEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="auth-field">
            <label htmlFor="signup-pass">Create password (at least 8 characters)</label>
            <div className="input-with-icon">
              <Lock size={16} className="input-icon" />
              <input
                id="signup-pass"
                type="password"
                placeholder="At least 8 characters"
                value={signupPassword}
                disabled={signupOtpSent}
                onChange={(e) => setSignupPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="auth-field">
            <label htmlFor="signup-password-confirmation">Confirm password</label>
            <div className="input-with-icon">
              <Lock size={16} className="input-icon" />
              <input
                id="signup-password-confirmation"
                type="password"
                placeholder="Re-enter your password"
                value={signupPasswordConfirmation}
                disabled={signupOtpSent}
                onChange={(e) => setSignupPasswordConfirmation(e.target.value)}
                autoComplete="new-password"
                required
              />
            </div>
          </div>

          {!signupOtpSent ? (
            <button
              type="button"
              className="btn-auth-primary"
              onClick={handleRequestSignupOtp}
              disabled={
                loading ||
                !signupEmail.trim() ||
                !signupName.trim() ||
                signupPassword.length < 8 ||
                signupPassword !== signupPasswordConfirmation
              }
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin" size={16} /> Preparing verification…
                </>
              ) : (
                <>
                  <Sparkles size={16} /> Send Account Verification Code
                </>
              )}
            </button>
          ) : (
            <>
              <div className="auth-field">
                <div className="field-header">
                  <label htmlFor="signup-otp-input">Verification Code (6 Digits)</label>
                  <button
                    type="button"
                    className="btn-resend"
                    disabled={countdown > 0 || loading}
                    onClick={handleRequestSignupOtp}
                  >
                    {countdown > 0 ? `Resend in ${countdown}s` : "Resend Code"}
                  </button>
                </div>
                <div className="input-with-icon">
                  <ShieldCheck size={16} className="input-icon" />
                  <input
                    id="signup-otp-input"
                    type="text"
                    maxLength={6}
                    placeholder="123456"
                    value={signupOtp}
                    onChange={(e) => setSignupOtp(e.target.value.replace(/\D/g, ""))}
                    autoFocus
                    required
                    className="otp-code-input"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="btn-auth-primary"
                disabled={loading || signupOtp.length !== 6}
              >
                {loading ? (
                  <>
                    <Loader2 className="animate-spin" size={16} /> Creating Account…
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={16} /> Verify &amp; Create Account
                  </>
                )}
              </button>
            </>
          )}
        </form>
      )}

    </div>
  );
}
