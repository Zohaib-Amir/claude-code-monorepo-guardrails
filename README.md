# claude-code-monorepo-guardrails

Two Claude Code hooks that hold Claude's edits in a TypeScript monorepo to a reviewer's checks. Built on [Claude Code hooks](https://code.claude.com/docs/en/hooks) and [path-scoped rules](https://code.claude.com/docs/en/memory), checked against Claude Code 2.1.291. Field names may drift between releases.

The repo is a stand-in: `apps/web` (React), `services/api` (Node) and `packages/contract` (types generated from `schema/api.json`, checked in).

- `hooks/guard-generated.mjs` (PreToolUse, `Edit|Write`) denies edits under `packages/contract/src/generated/` with `permissionDecision: "deny"`. The reason names the schema file and `npm run generate`. Bad stdin exits 2, since exit 1 does not block.
- `hooks/typecheck-workspace.mjs` (PostToolUse, `Edit|Write`) runs `tsc --noEmit` on the edited file's workspace only, returns at most 5 errors as `decision: "block"` with file:line, and prints nothing when clean.

## Run

```sh
npm install && npm test
npm run demo:hooks
```

No API key or Claude subscription needed. Tests and demo spawn the scripts named in `.claude/settings.json` with the payloads in `test/fixtures/`, which are hand-written to the documented schema, not recorded. PostToolUse cases edit a scratch copy under `.scratch/`.

## Output

The demo prints `deny` for an edit to the generated file, no decision for an edit to `apps/web/src/NoteList.tsx`, and `block` with `services/api/src/notes.ts:15:5 TS2322` for an edit that sets `createdAt: Date.now()`.

## Hook or CLAUDE.md

The docs call CLAUDE.md and `.claude/rules/` context, not enforcement. A rule became a hook when a script can check it every time and a miss is costly: hand edits to generated code get overwritten, and type errors spread. Rules needing judgment, like where fetch calls live, stay in `CLAUDE.md` and `.claude/rules/{web,api}.md`.

## Rough edges

- Edits made through Bash skip both hooks.
- Dependents of `packages/contract` are not rechecked when it changes.
- On Windows the hook commands need Git Bash.
- Not yet run in a live Claude Code session; the evidence is the tests.
