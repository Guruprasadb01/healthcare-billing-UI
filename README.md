# Healthcare Billing Frontend

React and TypeScript demo frontend for consultation billing. The Kotlin/
Micronaut backend is a separate service.

## Run locally

- Requirements: Node.js 22.x, npm, and the backend running at
  `http://127.0.0.1:8080`.
- From the project root:

  ```powershell
  npm ci
  npm run dev
  ```

- Open [http://127.0.0.1:5173](http://127.0.0.1:5173).
- The Vite proxy forwards `/login` and `/api` to the backend; local CORS
  configuration is not needed.
- To use a different backend, set `$env:BILLING_URL = "http://host:port"`
  before `npm run dev`.

## Demo accounts

These example accounts must be seeded in the backend:

| Role          | Username      | Password           |
| ------------- | ------------- | ------------------ |
| Billing staff | `billinguser` | `LocalStaff123!`   |
| Patient       | `patientuser` | `LocalPatient123!` |

Use synthetic data only. Do not use real patient information or production
credentials.

## Features

- In-memory login sessions, expiry, logout, and protected `/billing` route.
- Patient, insurance, and doctor form with Zod validation.
- Backend-calculated quote and billing summary.
- Billing staff see the appointment completion action; patients do not.
- Sanitized API errors and retry with the same completion ID while the page is
  open.

## API endpoints

- `POST /login` — returns `access_token`, `expires_in`, and `roles`.
- `POST /api/v1/billing/quote` — calculates a quote.
- `POST /api/v1/billing/complete/{uuid}` — completes a consultation.

## Tests and build

- `npm run lint` — ESLint
- `npm test` — Vitest unit/component tests
- `npm run test:coverage` — tests and coverage report in `coverage/`
- `npm run test:e2e` — Playwright browser tests
- `npm run build` — type-check and production build in `dist/`
- `npm run preview` — preview the production build

For Playwright, install Chromium once with `npx playwright install chromium`.
The E2E suite starts/reuses the local Vite server and mocks API responses; it
does not test live backend authorization.

## Assumptions and limitations

- The backend is not included. Demo credentials and API behavior depend on its
  configuration and seeded users.
- The frontend recognizes `billing_staff` and `patient` roles. Tokens are held
  in memory and are cleared on logout, expiry, or page reload.
- **Patient ownership is not enforced by this UI:** patients can edit the
  member ID and request a quote. The backend must authorize each patient and
  staff request.
- Hiding completion from patients is only a UI restriction. The backend must
  reject unauthorized completion requests.
- Completion retry IDs are lost on page reload; durable recovery needs backend
  support.
- This demo is not HIPAA-certified. Do not use real PHI. Production requires
  HTTPS, server-side authorization, audit logging, and organizational security
  and compliance review.
