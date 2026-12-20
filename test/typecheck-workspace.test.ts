import { rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { ROOT, applyEdit, loadFixture, runHook, scratchCopy } from '../scripts/hook-runner.mjs';

const copies: string[] = [];
afterEach(() => {
  for (const dir of copies.splice(0)) rmSync(dir, { recursive: true, force: true });
});

// PostToolUse runs after the tool, so apply the fixture's edit to a scratch
// copy first, optionally change more files, then run the hook against it.
function afterEdit(fixture: string, prepare?: (dir: string) => void) {
  const dir = scratchCopy();
  copies.push(dir);
  const payload = loadFixture(fixture, dir);
  applyEdit(payload.tool_input);
  prepare?.(dir);
  return runHook('PostToolUse', payload, dir);
}

describe('PostToolUse: hooks/typecheck-workspace.mjs', { timeout: 60_000 }, () => {
  it('prints nothing when the edited workspace typechecks', () => {
    expect(afterEdit('post-edit-clean.json')).toMatchObject({ code: 0, stdout: '' });
  });

  it('blocks with file:line when the edit breaks the types', () => {
    const { code, stdout } = afterEdit('post-edit-type-error.json');
    expect(code).toBe(0);
    const output = JSON.parse(stdout);
    expect(output.decision).toBe('block');
    expect(output.reason).toMatch(/^tsc --noEmit in services\/api reported 1 error:\n/);
    expect(output.reason).toMatch(/\nservices\/api\/src\/notes\.ts:15:5 TS2322 /);
  });

  it('only checks the workspace that contains the edited file', () => {
    // services/api is broken, but the edit is in apps/web.
    const breakApi = (dir: string) =>
      writeFileSync(join(dir, 'services/api/src/broken.ts'), 'export const n: number = "x";\n');
    expect(afterEdit('post-edit-clean.json', breakApi)).toMatchObject({ code: 0, stdout: '' });
  });

  it('sends back at most 5 errors', () => {
    const eight = Array.from({ length: 8 }, (_, i) => `export const n${i}: number = "x";\n`).join('');
    const addEight = (dir: string) => writeFileSync(join(dir, 'services/api/src/many.ts'), eight);
    const { reason } = JSON.parse(afterEdit('post-edit-type-error.json', addEight).stdout);
    expect(reason.split('\n')[0]).toBe('tsc --noEmit in services/api reported 9 errors, showing the first 5:');
    expect(reason.split('\n')).toHaveLength(6);
  });

  it('ignores files that are not TypeScript', () => {
    const payload = loadFixture('post-edit-clean.json');
    payload.tool_input.file_path = join(ROOT, 'README.md');
    expect(runHook('PostToolUse', payload)).toMatchObject({ code: 0, stdout: '' });
  });

  it('exits 2 (blocking) on bad stdin', () => {
    const { code, stderr } = runHook('PostToolUse', '{');
    expect(code).toBe(2);
    expect(stderr).toMatch(/^typecheck-workspace: /);
  });
});
