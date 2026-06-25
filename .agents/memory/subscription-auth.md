---
name: Subscription endpoint auth
description: GET /subscriptions and PATCH /subscriptions/:id are admin-only billing-state endpoints
---

`GET /subscriptions` (list, includes doctorName) and `PATCH /subscriptions/:id` (paymentStatus/status/startDate/endDate) mutate billing/payment state and MUST be admin-guarded.

**Why:** They were originally public; the admin Subscriptions page (filters, Mark Paid/Unpaid/Free/Expired, Extend expiry, CSV export) drives them, so leaving them open let any client tamper with payment state.

**How to apply:** Guard with the persisted-role pattern (resolve role from DB via `verifyAuthToken` → `users.role`, require `"admin"`, else 403) — same as `app-settings.ts` `getRole`. Also validate `paymentStatus` ∈ {free,paid,unpaid,expired} and `status` ∈ {active,inactive,expired} server-side to reject arbitrary strings.

Same lesson applies to `POST /doctors/:id/approve|reject|feature` — these were historically unguarded; they must require admin and write an audit entry. Privileged mutations (doctor approve/reject/feature, admin/assistant reset-password, assistant create/delete) should all call `writeAudit` from `lib/admin.ts` so audit-log coverage stays comprehensive.
