# Elhoda Admin Dashboard

Independent Next.js application for the Elhoda administration UI. It uses the
existing shared API; it does not connect directly to MongoDB or Cloudinary.

## Local setup

1. Create `.env.local` and set `NEXT_PUBLIC_API_URL` to the shared API origin
   (without `/api`). `NEXT_PUBLIC_BASE_API_URL` remains supported for existing
   deployments.
2. Install dependencies with `npm install`, then use `npm run dev`.

The dashboard signs in through the API using an API-managed email/password
account. The API bootstraps the configured `INITIAL_ADMIN_EMAIL` as its
superadministrator on startup. Only this account can create administrator
accounts through the separate administrator-creation page. Roles cannot be
changed after account creation. Customer accounts are created through guest
registration;
administrators cannot create accounts, while they can suspend or reactivate
customers. The user list supports searching and role/status filtering, and
profile changes are restricted to the signed-in account owner. Add the exact
HTTPS dashboard origin to the API's `FRONTEND_URL` allowlist. Never put
MongoDB credentials, Cloudinary secrets, or the API signing secret in this
project.

For the initial superadministrator, set `INITIAL_ADMIN_EMAIL` and
`INITIAL_ADMIN_PASSWORD` in the API environment (the username is an email
address). A customer account with the configured email is never promoted
automatically; the API refuses to start until the conflict is resolved. Keep
the credentials private and use a unique password of at least 12 characters.

The `/admin/contacts` page uses the API's protected contact-management
endpoints and provides search, status filtering, and message details.

The dashboard uses Next.js 16.5.0 and `eslint-config-next` 16.5.0. As of
2026-12-06, both `npm audit` and `npm audit --omit=dev` report zero
vulnerabilities. Re-run the audits when dependencies change and before release.
