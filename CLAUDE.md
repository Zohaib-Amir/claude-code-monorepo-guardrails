# Notes monorepo

A small React + Node TypeScript monorepo with Claude Code hooks that check every edit.

## Layout

- `apps/web`: React UI. Typechecked only; there is no bundler or dev server yet.
- `services/api`: Node HTTP service on `node:http`.
- `packages/contract`: API types shared by both. `src/generated/` is generated from `schema/api.json`.
- `hooks/`: the hook scripts that `.claude/settings.json` runs. Tests and fixtures live in `test/`.

## Commands

- `npm test`: Vitest suite for the hooks and the generated types
- `npm run typecheck`: `tsc --noEmit` in every workspace
- `npm run generate`: rewrite `packages/contract/src/generated/` from the schema
- `npm run demo:hooks`: print the hook decisions for the sample payloads

## Enforced by hooks

- Edit and Write calls under `packages/contract/src/generated/` are denied. Change `packages/contract/schema/api.json`, then run `npm run generate`.
- After an Edit or Write to a `.ts`/`.tsx` file, `tsc --noEmit` runs for that file's workspace. Errors come back as file:line; fix them before moving on.

## Conventions (not enforced)

- Take API shapes from `@notes/contract`. Do not redeclare them in apps or services.
- Use `import type` for type-only imports (`verbatimModuleSyntax` is on).
- A change to `packages/contract` can break `apps/web` or `services/api`, and the hook only checks the workspace you edited. Run `npm run typecheck` after contract changes.
- When you change a hook, update its test in `test/` and run `npm test`.
- Workspace rules: `.claude/rules/web.md` and `.claude/rules/api.md`.
