# Authentication and account recovery

## Sign-in and registration

The designated Super Admin at `bikashengineering100@gmail.com` signs in with
an emailed verification code. Password sign-in and password reset are disabled
for that account. Email-code sign-in is also restricted to that exact email
address when it has the `Super Admin` role.

Other approved users sign in with their password. They can request a password
reset code by email; reset codes are short-lived and single-use.

New users verify their email before a pending account is created. Pending
registrations have no roles and cannot create a session. A Super Admin must
approve the account and select its role or reject it before the user can access
BEOS.

## Initializing the designated Super Admin

Run the one-time bootstrap command only in an authorized environment connected
to the intended BEOS database, after verifying the environment and applying
the current database migrations:

```sh
pnpm --filter api bootstrap:super-admin
```

The operation is idempotent. It creates the designated account with a
cryptographically random password that is never displayed, or promotes the
existing account without changing its password hash. In both cases it ensures
the account is active, approved, and assigned the `Super Admin` role. The user
must have working email delivery to sign in using the verification code.

Optionally set `BOOTSTRAP_SUPER_ADMIN_NAME` to choose the full name when the
account is first created. The existing full name is preserved on subsequent
runs. Never run the command against production until the database target,
backup, and deployment procedure have been independently verified.
