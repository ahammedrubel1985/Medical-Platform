---
name: Auth token signing
description: QRX auth tokens are HMAC-signed; how to add/verify auth correctly across the API server
---

# Auth token signing (QRX api-server)

Auth tokens are HMAC-signed, not plain base64. Format:
`base64url(userId:role:ts) + "." + base64url(HMAC-SHA256(payload, SESSION_SECRET))`.

The single source of truth is `artifacts/api-server/src/lib/token.ts`:
- `createAuthToken(userId, role)` — issue (only used at login + register in `auth.ts`)
- `verifyAuthToken(auth)` — returns `{userId, role, ts}` or `null` (strips `Bearer `, checks sig with `timingSafeEqual`)
- `getUserIdFromAuth(auth)` — convenience `number | null`

**Rule:** every place that reads identity from a token MUST go through `verifyAuthToken`. Never hand-decode a token with `Buffer.from(..., "base64")` — that path is forgeable and was the original vulnerability (any userId, including admin, could be forged).

**Why:** the old model was `base64(userId:role:ts)` with no signature, so a crafted userId impersonated any user. HMAC closes this. Role is still always re-read from the DB (`getActor`/`getAuthUser`), never trusted from the token claim.

**How to apply:**
- New protected route → resolve identity via `getActor` (admin/audit) or `verifyAuthToken` + DB lookup. Do not write a new inline decoder.
- Admin/sensitive endpoints must actually CALL the guard. Two admin reads (`/admin/stats`, `/admin/doctors`) were historically unguarded (returned data with no token) — distinct bug from forgery; always add the `getAuthUser` + `role === "admin"` check.
- Fail-closed: if `SESSION_SECRET` is unset, `verifyAuthToken` returns null and everything is unauthorized.
- Changing the token format invalidates all existing localStorage sessions (forces re-login). Accepted tradeoff.
