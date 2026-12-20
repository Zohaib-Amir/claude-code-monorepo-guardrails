---
paths:
  - "apps/web/**/*.{ts,tsx}"
---

# apps/web

- Function components only. Type props inline or with a local `type`.
- Data shapes come from `@notes/contract`. If one is missing, add it to `packages/contract/schema/api.json` and run `npm run generate`; do not declare it locally.
- Network calls go through `src/api.ts`. Components get data as props or from `App`.
- No `any`. Cast JSON to a contract type only inside `src/api.ts`.
- Relative imports have no extension (`moduleResolution: bundler`).
