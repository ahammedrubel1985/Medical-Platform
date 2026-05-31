---
name: SelectItem empty values
description: Radix UI Select.Item rejects empty string values — always use a sentinel like "all".
---

**Rule:** Never use `value=""` on a `<SelectItem>` component. Radix UI throws a runtime error: "A <Select.Item /> must have a value prop that is not an empty string."

**Why:** The Select component uses empty string to signal "no selection" / clear state internally. Passing `""` as a real item value conflicts with that.

**How to apply:**
- Use `value="all"` (or another non-empty sentinel) for "All/Any" options.
- Before sending to API, check `value !== "all"` before including in query params:
  ```ts
  departmentId: filter && filter !== "all" ? Number(filter) : undefined
  ```
