---
name: LanguageContext pattern
description: en/bn language toggle, geo default semantics, and how to add translated strings
---

- en/bn toggle stored in localStorage `rxm_lang`. A saved value (manual toggle OR
  persisted geo result) is authoritative and short-circuits geo detection.
- Use key-lookup tables in the `T` object, not a full i18n library. Add the same
  key to BOTH `en` and `bn` blocks. Duplicate keys across the object are a TS1117
  error — before adding a key, grep the file (e.g. `phone:`, `email:`) since many
  generic labels already exist near the top of each block.

## Geo language default (decision)

Rule: default to Bangla whenever the detect endpoint resolves country to `"BD"`,
INCLUDING the backend's uncertain fallback `{ country: "BD", detected: false }`.
Only an explicitly resolved non-BD country switches to the English (international)
default. A total fetch failure leans Bangla but is NOT persisted, so a later
successful detect can still correct an international visitor.

**Why:** QRX is a Bangladesh-focused product (QRX.COM.BD). An earlier version
gated Bangla on `detected === true && country === "BD"`, which forced English on
every uncertain/fallback path — wrong for the primary BD audience. Code review
rejected that. Backend `/api/locations/detect` returns `{country:"BD",
detected:false}` as its own fallback, so the frontend must treat BD-country as
Bangla regardless of the `detected` flag.

**How to apply:** Do not re-tighten the condition back to requiring
`detected === true`. Do NOT change the backend detect endpoint — HomePage relies
on its current response shape.
