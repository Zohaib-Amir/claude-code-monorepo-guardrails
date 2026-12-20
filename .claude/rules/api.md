---
paths:
  - "services/api/**/*.ts"
---

# services/api

- Handlers in `src/notes.ts` take and return `@notes/contract` types. `src/server.ts` only routes, validates and serialises.
- Validate request bodies with a type guard before use. Bad input gets a 400 with `{ "error": string }`.
- Relative imports end in `.js` (`module: nodenext`).
- Use `node:` built-ins. Ask before adding a dependency.
- Keep state behind functions in `src/notes.ts` so a real store can replace the in-memory array later.
