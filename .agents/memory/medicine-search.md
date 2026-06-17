---
name: Medicine database & search
description: How the medicine autocomplete dataset, indexing, and ranked search work
---

# Medicine database & search

The medicines table is populated by a repeatable seed at
`scripts/src/seed-medicines.ts` (run via `pnpm --filter @workspace/scripts run
seed:medicines`). It is idempotent: it deletes all rows then re-inserts the full
list, so editing the list and re-running fully replaces the dataset. Admin edits
made through the UI will be wiped by a re-seed — only re-seed intentionally.

**Indexing:** the seed enables `pg_trgm` and creates GIN trigram indexes
(`medicines_brand_trgm_idx`, `medicines_generic_trgm_idx`) for fast ILIKE
substring search; the schema also declares btree indexes on brand/generic.
**Why:** ILIKE '%term%' substring search needs trigram GIN to stay fast; btree
alone only helps prefix.

**Search ranking** (GET /medicines route): matches brand/generic/strength/
dosageForm via ILIKE; orders by CASE — brand-prefix(0) > generic-prefix(1) >
brand-substring(2) > generic-substring(3) — then alphabetical brand; capped 50.

**Admin gating:** POST/PUT/DELETE /medicines are admin-only via the persisted
users.role (decode token only for userId, never trust the token role claim).
