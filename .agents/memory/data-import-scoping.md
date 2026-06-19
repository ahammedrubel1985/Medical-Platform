---
name: Data import scoping & bulk export
description: How the migrations import endpoint is scoped per-doctor and why bulk exports must paginate
---

# Migrations import doctor-scoping

The `/migrations/*` import endpoints are usable by admin OR doctor/assistant (when `actor.doctorId` is set). For non-admin actors the server forces `scopeDoctorId = actor.doctorId` so row-supplied `doctorId` cannot insert into another doctor's data; list and rollback are restricted to the batch owner. Supported entities: `medicines`, `appointments`, `patients` (patients = appointment rows status completed, dedup by phone+doctorId).

**Why:** doctors get a self-service import page (DoctorImportPage) reusing the same hooks; without server-side scoping a crafted row could leak across doctors.

**How to apply:** never trust client doctorId for non-admin; keep `canImport()` + `scopeDoctorId` invariant when adding new import entity branches.

# Bulk export must paginate

Admin prescription list backend clamps `limit` to 200. A "bulk/all" export that issues a single request with `limit: 200` silently truncates larger datasets. Loop pages (page=1,2,… limit 200) until collected length >= `total`.

**Why:** a single-shot fetch labelled "all" misleads users when results exceed 200.
