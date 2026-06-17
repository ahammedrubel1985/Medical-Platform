---
name: Prescription endpoint auth
description: Why prescription read/write endpoints are doctor-scoped despite the app's permissive token model
---

# Prescription endpoint auth

`GET /prescriptions` (list), `GET /prescriptions/:id`, and `PUT /prescriptions/:id`
are scoped to the owning doctor via a `getDoctorId(token)` helper (base64 token →
userId → `users.doctorId`). Return 401 when no token, 403 when
`presc.doctorId !== callerDoctorId`. The list forces the filter to the caller's
own doctorId and ignores any `?doctorId` query param. Assistants share their
doctor's id, so they pass the check.

**Why:** the full prescription payload contains patient PHI (name/phone/clinical
detail/items) and ids are sequential/predictable, so leaving these reads public is
broken access control. Public, non-PHI verification goes through
`GET /prescriptions/verify/:ref` instead (returns only minimal validity info, and
only for `status === "final"`).

**How to apply:** any new endpoint that returns full prescription/patient detail
must apply the same `getDoctorId` ownership check. Keep `/verify/:ref` as the only
public surface, and keep it minimal. Note the app's general model is documented as
"simple token auth" / permissive — prescriptions are the deliberate exception
because of PHI.
