---
name: Password reset & account flows
description: How password reset/change is wired across roles, and the standing auth-model caveat
---

# Password reset & change flows

- `password_reset_tokens` table: single-use tokens (marked `used`) with `expiresAt`. Reuse and expired/unknown tokens return a generic 400 ("Invalid or expired token").
- `POST /auth/forgot-password` ALWAYS returns a generic success message regardless of whether the email exists (anti-enumeration). Frontend ForgotPasswordPage mirrors this — shows success even on error.
- Reset link base = `process.env.APP_URL || "https://qrx.com.bd"`, emailed via `saveEmailLog` (status "pending"; actual send depends on SMTP config).
- Self-service: `POST /auth/change-password` (verifies currentPassword). Doctor→assistant: `POST /assistants/:id/reset-password` (doctor-scoped). Admin→anyone: `POST /admin/users/reset-password` by email.
- Shared frontend `ChangePasswordCard` is reused on AssistantSettings, DoctorProfile; admin uses an inline reset-by-email card on AdminSettings.

**Auth-model caveat (NOT introduced here):** all these endpoints inherit the platform's forgeable token model (`base64(userId:role:ts)`). Admin/doctor guards re-fetch the **persisted** user row and check its DB `role`, but the `userId` itself is unsigned/spoofable. A real fix (signed JWT / server session) is a cross-cutting auth rebuild — out of scope for any single feature task. Surface it as its own task, do not bolt it onto feature work.
