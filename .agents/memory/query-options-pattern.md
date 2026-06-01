---
name: Query options pattern
description: TanStack Query v5 with orval-generated hooks requires queryKey in every query options object
---

# Query options pattern

**Why:** Orval generates TanStack Query v5 hooks. In v5, passing a `query` option object without `queryKey` causes a TypeScript error: "Property 'queryKey' is missing".

## Rule

Every `query: { ... }` option block passed to a generated hook MUST include `queryKey`:

```tsx
// CORRECT
useGetMe({ query: { queryKey: ["me", token], enabled: !!token, retry: false } });
useListMedicines({ q: value, limit: 8 }, { query: { queryKey: ["medicines", value], enabled: value.length >= 2 } });
useListNotifications({ query: { queryKey: ["notifications"], refetchInterval: 30000, enabled: !!user } });

// WRONG — missing queryKey
useGetMe({ query: { enabled: !!token } });
```

**How to apply:** Any time you write `query: {` in a hook call, immediately add `queryKey: [...]` as the first property. Use descriptive keys that include relevant params.
