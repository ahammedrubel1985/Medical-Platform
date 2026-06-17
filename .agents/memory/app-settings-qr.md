---
name: App settings & admin QR toggle
description: Global app_settings table, admin-role enforcement, and effective prescription QR rule
---

# App settings & admin global QR toggle

Single-row `app_settings` table holds global flags (currently
`prescriptionQrEnabled`). Public `GET /app-settings` returns the non-sensitive
flag; admin-only `PUT /admin/app-settings` updates it.

**Effective prescription QR on a printout = admin global toggle AND the
per-doctor `showQr` flag.** Either being off hides the QR.

**Why:** spec requires QR display to be governable by both admin and doctor.

**Admin auth in the simple-token model:** the token is base64(userId:role:ts) and
is NOT signed, so the role claim inside it is spoofable. Admin route guards must
look up the user and trust the PERSISTED `users.role`, never the token's role
segment. (Decode token only to get the userId.)
