import { PasswordChangeForm } from "@/components/account/password-change-form";

export default function AccountPage() {
  return (
    <main className="workspace-page account-page">
      <header className="page-heading">
        <div>
          <h1>Account security</h1>
          <p>Change your BEOS password and sign in again with the new one.</p>
        </div>
      </header>
      <section className="admin-panel account-security-card">
        <h2>Change password</h2>
        <p>
          Your current password is required. Changing it closes your existing
          BEOS sessions.
        </p>
        <PasswordChangeForm />
      </section>
    </main>
  );
}
