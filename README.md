# Elhoda Admin Dashboard

Independent Next.js application for the Elhoda administration UI. It uses the
existing shared API; it does not connect directly to MongoDB or Cloudinary.

## Local setup

1. Create `.env.local` and set `NEXT_PUBLIC_API_URL` to the shared API origin
   (without `/api`). `NEXT_PUBLIC_BASE_API_URL` remains supported for existing
   deployments.
2. Install dependencies with `npm install`, then use `npm run dev`.

The dashboard signs in through the API using an API-managed email/password
account. The configured `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD`
credentials create the first administrator on first login when no other admin
exists. Administrators can create accounts and select their role from
`/admin/users`; this route is protected by the API's current administrator role
check. Add the exact HTTPS dashboard origin to the API's `FRONTEND_URL`
allowlist. Never put MongoDB credentials, Cloudinary secrets, or the API
signing secret in this project.

For the initial administrator, set `INITIAL_ADMIN_EMAIL` and
`INITIAL_ADMIN_PASSWORD` in the API `.env` (the username is an email address).
These credentials continue to authenticate the configured admin account after
other admins are added, but can create that account only when no admin exists.
A customer account with the configured email is never promoted automatically.
Keep the credentials private and use a unique password of at least 12 characters.

The `/admin/contacts` page is currently a UI-only stub; it is not yet connected
to the API's protected contact-management endpoints.

The dashboard uses Next.js 16.5.0 and `eslint-config-next` 16.5.0. As of
2026-12-06, both `npm audit` and `npm audit --omit=dev` report zero
vulnerabilities. Re-run the audits when dependencies change and before release.
