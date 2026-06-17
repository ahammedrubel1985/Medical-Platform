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

## Medical notation stays language-agnostic (decision)

Rule: clinical notation is NOT translated and is NOT language-dependent — it is
identical in both en/bn modes and persisted in a single canonical form. This
covers: dose patterns (১+০+০, ১ চামচ), meal-timing chips (খালি পেটে…), duration
day/month words (দিন/মাস), and abbreviations (BP, Pulse, Temp, Wt/Ht units, C/C,
O/E, IX, Dx, Rx). Only surrounding UI labels/placeholders/buttons get translated.

**Why:** These are standard prescription shorthand a BD doctor reads the same way
regardless of UI language; translating them would fragment stored records. Code
review specifically rejected persisting prescription `duration` with a
language-dependent value (`L.dayWord/L.monthWord`) because it makes historical
data mixed/unparseable by UI mode.

**How to apply:** Persist these as one canonical string (currently Bangla, to
match the always-Bangla dose/timing cluster) and never key them off `isBn`. Do
localize genuine prose advice chips (ADVICE_CHIPS_EN vs _BN) and locale-formatted
dates (`L.dateLocale` → `bn-BD`/`en-GB` for `toLocaleDateString`).

## Large page i18n pattern (NewPrescriptionPage)

For a big page with hundreds of strings, a module-level `rxLabels(isBn)` returning
a frozen label object (typed `RxLabels`) wired as `const L = rxLabels(isBn)` is
preferred over many `t("key")` calls. Pass `L` as a prop into subcomponents
(e.g. PrintView, TemplateSection) rather than re-deriving language inside them.
