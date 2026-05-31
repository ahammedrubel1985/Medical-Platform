---
name: Auth token setup
description: How token-based auth is wired up in the web frontend for this project.
---

**Rule:** Call `setAuthTokenGetter(() => localStorage.getItem("auth_token"))` in `main.tsx` (before rendering the app) to attach the Bearer token to all API requests.

**Why:** The `customFetch` in `@workspace/api-client-react` checks a module-level auth getter before every request. Without this setup, authenticated endpoints return 401.

**How to apply:**
- Import `setAuthTokenGetter` from `@workspace/api-client-react` in `main.tsx`
- Call it once before `createRoot(...).render(...)`
- The `AuthContext` stores the token in `localStorage` under key `"auth_token"` on login
- On logout, remove the key from localStorage

**Note:** Do NOT use `setAuthTokenGetter` in production web apps that use HttpOnly cookies — it's only for token-based (localStorage) auth flows.
