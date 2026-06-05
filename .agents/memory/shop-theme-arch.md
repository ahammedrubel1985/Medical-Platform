---
name: Shop + Theme architecture
description: How the shop, dark/light theme, and visitor registration are wired in this project
---

# Shop, Theme & Registration Architecture

## Dark/Light Theme
- `ThemeContext` at `artifacts/rxmanager/src/contexts/ThemeContext.tsx`
- Wraps App in `App.tsx` inside `ThemeProvider`
- Toggles `document.documentElement.classList.add/remove("dark")` — the CSS already has full `.dark` token overrides
- Persists preference in `localStorage["theme"]`
- `useTheme()` hook exposes `theme`, `toggleTheme`, `setTheme`
- Toggle button added to both `PublicLayout` (header + footer) and `DashboardLayout` (top bar)

## Visitor Registration
- `POST /api/auth/register` — creates a `patient` role user (name, email, password required)
- Returns same `AuthResponse` (user + token) as login
- `RegisterPage` at `/register` — optional for browsing, required for checkout
- Users table has no `phone` field — do NOT add it without a schema change

## Shop
- DB tables: `shop_products`, `shop_cart`, `shop_orders`, `shop_order_items`
- All shop routes in `artifacts/api-server/src/routes/shop.ts`
- Registered in `routes/index.ts` as `shopRouter`
- `/shop/cart/clear` DELETE must be registered BEFORE `/shop/cart/:id` DELETE (Express path ordering)
- Products seeded via direct SQL: 15 medical products across 5 categories
- Public browsing, auth-required for add-to-cart and checkout
- When unauthenticated user clicks "Add to Cart" → toast + redirect to `/login`

## Auth middleware pattern (shop.ts)
- Inline `authMiddleware` and `adminMiddleware` functions in shop.ts (not shared middleware)
- `req.userId` set from decoded base64 token
- **Why:** no shared middleware file exists yet; kept inline to avoid cross-artifact complexity

**How to apply:** Adding new authenticated shop routes → copy the inline auth/admin middleware pattern from shop.ts.
