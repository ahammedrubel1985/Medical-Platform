---
name: JSX strict chars
description: The > character in JSX text nodes fails esbuild in this project's Vite setup.
---

**Rule:** Never write a raw `>` character inside JSX text nodes (e.g. `<span>BMDC >6 yrs</span>`).

**Why:** esbuild in strict mode rejects `>` as invalid inside JSX elements even though it's technically valid per spec.

**How to apply:**
- Rephrase: "7+ yrs" instead of ">6 yrs"
- Or use expression: `{">"}`
- This applies only to `>` in text content, not in JSX attributes.
