"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiFetch, jsonBody } from "@/lib/api";
import { Button, Field } from "../ui";

export function PasswordChangeForm() {
  const router = useRouter();
  const client = useQueryClient();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (newPassword !== confirmPassword) {
      setError("The new passwords do not match.");
      return;
    }
    setSaving(true);
    try {
      await apiFetch<void>("/auth/change-password", {
        method: "POST",
        ...jsonBody({ currentPassword, newPassword }),
      });
      client.clear();
      toast.success("Password changed. Sign in with your new password.");
      router.replace("/login?password=changed");
    } catch (submissionError) {
      setError(
        submissionError instanceof Error
          ? submissionError.message
          : "Could not change your password.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="stack-form account-password-form" onSubmit={submit}>
      <Field
        label="Current password"
        type="password"
        autoComplete="current-password"
        minLength={11}
        maxLength={128}
        required
        value={currentPassword}
        onChange={(event) => setCurrentPassword(event.target.value)}
      />
      <Field
        label="New password"
        type="password"
        autoComplete="new-password"
        minLength={12}
        maxLength={128}
        required
        value={newPassword}
        onChange={(event) => setNewPassword(event.target.value)}
      />
      <Field
        label="Confirm new password"
        type="password"
        autoComplete="new-password"
        minLength={12}
        maxLength={128}
        required
        value={confirmPassword}
        onChange={(event) => setConfirmPassword(event.target.value)}
      />
      <p className="form-help">Use at least 12 characters for your new password.</p>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <Button disabled={saving}>
        {saving ? "Changing password…" : "Change password"}
      </Button>
    </form>
  );
}
