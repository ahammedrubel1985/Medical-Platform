# QRX

QRX (QRX.COM.BD) — a full-stack medical platform for Bangladesh: doctor directory, appointment booking, prescription management, live patient queue system, and admin panel.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080, served at /api)
- `pnpm --filter @workspace/rxmanager run dev` — run the frontend (port 25108, served at /)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + Tailwind CSS + shadcn/ui + wouter
- API: Express 5 + Zod validation
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec → React Query hooks)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — Source of truth for all API contracts
- `lib/db/src/schema/` — Drizzle ORM schema files (users, doctors, appointments, queue, prescriptions, medicines, subscriptions, banners)
- `lib/api-client-react/src/generated/` — Generated React Query hooks (do not edit manually)
- `lib/api-zod/src/generated/` — Generated Zod schemas (do not edit manually)
- `artifacts/api-server/src/routes/` — Express route handlers
- `artifacts/rxmanager/src/pages/` — React page components
- `artifacts/rxmanager/src/contexts/AuthContext.tsx` — Auth state management

## Architecture decisions

- **No auth-required booking**: Patients can book appointments without login (no account needed)
- **Signed token auth**: Token = `base64url(userId:role:ts).HMAC-SHA256(payload, SESSION_SECRET)`, created/verified only via `artifacts/api-server/src/lib/token.ts` (`createAuthToken` / `verifyAuthToken` / `getUserIdFromAuth`). Stored in localStorage, attached via `setAuthTokenGetter` in main.tsx. Every decode site MUST call `verifyAuthToken` (signature is checked, so a forged userId is rejected — fail-closed if `SESSION_SECRET` is unset). Changing the token format invalidates all existing sessions (forces re-login).
- **Prescription PHI exception**: `GET`/`PUT /prescriptions/:id` are scoped to the owning doctor (assistants share the doctor id) — they return/modify patient PHI, so they are NOT public despite the otherwise-permissive token model. Public, non-PHI access is only via `GET /prescriptions/verify/:ref` (minimal info, final-only).
- **Subscription fee structure**: BMDC ≤3 years → free, 4–6 years → ৳500, >6 years → ৳1000
- **Queue management**: Doctors manage their own live queue; TV display page at `/queue-display?doctorId=N`. On the prescription page, a final save from the queue auto-advances (seen + next) and stages the next serving patient, who auto-loads into the next Rx.
- **Global app settings**: Single-row `app_settings` table holds platform-wide flags. `prescriptionQrEnabled` is an admin global QR toggle; effective Rx-print QR = admin toggle AND per-doctor `showQr`. Admin route guards trust persisted `users.role` (re-read from DB), never the token's role claim. Tokens are HMAC-signed (see Signed token auth), so the userId cannot be forged; role is still always loaded from the DB.
- **Doctor↔user link**: A doctor user is linked to its profile via `users.doctorId → doctors.id` (set during `/doctor-register`). Seeded test doctors must have this set manually or the doctor portal / assistants break.
- **Assistant sub-admin**: Doctors create assistant accounts (`role: "assistant"`, `users.doctorId` = doctor's profile id). Assistants are scoped to that doctor's bookings, can add offline/walk-in appointments, and record vitals (BP/pulse/temp/weight/height) that auto-fill into the doctor's prescription.
- **Bangladesh-focused**: BDT (৳) currency, BMDC doctor verification, BD districts for locations

## Product

- **Public**: Homepage with doctor search, `/doctors` directory with filters, `/doctors/:id` profile + appointment booking, `/track` queue tracker, `/doctor-register` BMDC registration
- **Doctor Workspace**: Dashboard, appointments management, live queue control, prescription writer with medicine autocomplete, patient history
- **Admin Panel**: Stats dashboard, doctor approvals, subscription management, all-doctors management
- **TV Display**: `/queue-display?doctorId=N` — fullscreen queue display for clinic waiting rooms

## Test Credentials

- Admin: `admin@qrx.com.bd` / `admin123`
- Doctor: `amir@example.com` / `doctor123`
- Assistant: `assistant@qrx.com.bd` / `assist123` (scoped to Dr. Amir Hossain)

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- **Regenerate after API spec changes**: Run `pnpm --filter @workspace/api-spec run codegen` after editing `lib/api-spec/openapi.yaml`
- **SelectItem values**: Never use empty string `""` as SelectItem value — use `"all"` or a sentinel and check against it before sending to API
- **JSX text**: Avoid raw `>` character in JSX text nodes — use `{">"} ` or rephrase (esbuild strict mode)
- **DB push**: Run `pnpm --filter @workspace/db run push` after schema changes before restarting API server

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
