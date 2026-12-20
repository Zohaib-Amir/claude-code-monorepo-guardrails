// Pipes three hand-written sample payloads (test/fixtures) through the hook
// scripts that .claude/settings.json points at and prints each decision.
import { rmSync } from 'node:fs';
import { relative } from 'node:path';
import { ROOT, applyEdit, loadFixture, runHook, scratchCopy } from './hook-runner.mjs';

const cases = [
  ['PreToolUse', 'pre-edit-generated.json'],
  ['PreToolUse', 'pre-edit-source.json'],
  ['PostToolUse', 'post-edit-type-error.json'],
];

console.log('Sample payloads from test/fixtures, run through the hooks in .claude/settings.json.');
for (const [i, [event, fixture]] of cases.entries()) {
  // PostToolUse runs after the edit, so apply it first, to a scratch copy.
  const root = event === 'PostToolUse' ? scratchCopy() : ROOT;
  try {
    const payload = loadFixture(fixture, root);
    if (root !== ROOT) applyEdit(payload.tool_input);
    const file = relative(root, payload.tool_input.file_path).replaceAll('\\', '/');
    console.log(`\n${i + 1}. ${event} ${payload.tool_name} ${file}  (${fixture})`);
    report(runHook(event, payload, root));
  } finally {
    if (root !== ROOT) rmSync(root, { recursive: true, force: true });
  }
}

function report({ code, stdout, stderr }) {
  if (code !== 0) return show('error', `exit ${code}: ${stderr.trim()}`);
  if (!stdout.trim()) return show('decision', 'none (exit 0, no output), so the normal permission flow applies');
  const out = JSON.parse(stdout);
  show('decision', out.hookSpecificOutput?.permissionDecision ?? out.decision);
  show('reason', out.hookSpecificOutput?.permissionDecisionReason ?? out.reason);
}

function show(label, text) {
  console.log(`   ${`${label}:`.padEnd(10)}${text.replaceAll('\n', `\n${' '.repeat(13)}`)}`);
}
