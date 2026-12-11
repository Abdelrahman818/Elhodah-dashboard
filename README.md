# Elhoda Admin Dashboard

Independent Next.js application for the Elhoda administration UI. It uses the
existing shared API; it does not connect directly to MongoDB or Cloudinary.

## Local setup

1. Create `.env.local` and set `NEXT_PUBLIC_API_URL` to the shared API origin
   (without `/api`). `NEXT_PUBLIC_BASE_API_URL` remains supported for existing
   deployments.
2. Install dependencies with `npm install`, then use `npm run dev`.

The dashboard supports API-managed email/password sign-in and Google sign-in
for an existing active administrator whose verified Google email matches the
admin account. Set `NEXT_PUBLIC_FIREBASE_API_KEY`,
`NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, and
`NEXT_PUBLIC_FIREBASE_APP_ID` to the public Firebase web-app configuration.
Enable Google in Firebase Authentication and add the dashboard origin to its
authorized domains. The API verifies the Google ID token and issues the
dashboard's API bearer token; protected requests still check the account's
MongoDB admin role. Add the exact HTTPS dashboard origin to the API's
`FRONTEND_URL` allowlist. Never put MongoDB credentials, Cloudinary secrets,
Firebase service-account credentials, or the API signing secret in this project.

For the initial administrator, set `INITIAL_ADMIN_EMAIL` and
`INITIAL_ADMIN_PASSWORD` in the API `.env` (the username is an email address).
On first login, the API creates that admin account only if no other admin is
registered. Once another admin exists, the configured credentials are
rejected; sign in with the other admin's account. A customer account with the
configured email is never promoted automatically. Keep the credentials
private and use a unique password of at least 12 characters.

The `/admin/contacts` page is currently a UI-only stub; it is not yet connected
to the API's protected contact-management endpoints.

The dashboard uses Next.js 16.5.0 and `eslint-config-next` 16.5.0. As of
2026-12-06, both `npm audit` and `npm audit --omit=dev` report zero
vulnerabilities. Re-run the audits when dependencies change and before release.
