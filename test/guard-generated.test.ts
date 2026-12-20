import { describe, expect, it } from 'vitest';
import { loadFixture, readSettings, runHook } from '../scripts/hook-runner.mjs';

const decision = (stdout: string) => JSON.parse(stdout).hookSpecificOutput;

describe('PreToolUse: hooks/guard-generated.mjs', () => {
  it('both hooks are registered for Edit|Write in .claude/settings.json', () => {
    const { PreToolUse, PostToolUse } = readSettings().hooks;
    expect([PreToolUse[0].matcher, PostToolUse[0].matcher]).toEqual(['Edit|Write', 'Edit|Write']);
  });

  it('denies an Edit to a generated file and names the source file and command', () => {
    const { code, stdout } = runHook('PreToolUse', loadFixture('pre-edit-generated.json'));
    expect(code).toBe(0);
    expect(decision(stdout)).toEqual({
      hookEventName: 'PreToolUse',
      permissionDecision: 'deny',
      permissionDecisionReason:
        'packages/contract/src/generated/api.ts is generated from packages/contract/schema/api.json. ' +
        'Change packages/contract/schema/api.json instead, then run `npm run generate` to regenerate it.',
    });
  });

  it('denies a Write to a Windows-style backslash path', () => {
    const { code, stdout } = runHook('PreToolUse', loadFixture('pre-write-generated-windows.json'));
    expect(code).toBe(0);
    expect(decision(stdout).permissionDecision).toBe('deny');
    expect(decision(stdout).permissionDecisionReason).toMatch(/^packages\/contract\/src\/generated\/api\.ts is generated/);
  });

  it('prints nothing for a source file, leaving the normal permission flow in charge', () => {
    expect(runHook('PreToolUse', loadFixture('pre-edit-source.json'))).toMatchObject({ code: 0, stdout: '' });
  });

  it.each(['not json', '', '{"tool_name":"Edit","tool_input":{}}'])('exits 2 (blocking) on bad stdin: %j', (stdin) => {
    const { code, stdout, stderr } = runHook('PreToolUse', stdin);
    expect(code).toBe(2);
    expect(stdout).toBe('');
    expect(stderr).toMatch(/^guard-generated: /);
  });
});
