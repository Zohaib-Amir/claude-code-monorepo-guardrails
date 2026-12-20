#!/usr/bin/env node
// PreToolUse hook for Edit|Write. Denies edits to generated files and tells
// Claude which source file to change and which command regenerates the output.
// Input and output follow https://code.claude.com/docs/en/hooks
// (checked against Claude Code 2.1.291).
import { writeSync } from 'node:fs';

// Matched against the path with forward slashes, anywhere after a "/", so the
// rule works for absolute paths, any checkout location and Windows paths.
const GENERATED = [
  {
    dir: 'packages/contract/src/generated/',
    source: 'packages/contract/schema/api.json',
    command: 'npm run generate',
  },
];

let input;
try {
  input = JSON.parse(await readStdin());
} catch {
  fail('stdin is not valid JSON');
}
const filePath = input?.tool_input?.file_path;
if (typeof filePath !== 'string' || filePath === '') fail('tool_input.file_path is missing');

// Claude Code sends Windows paths with backslashes, even under Git Bash.
const path = filePath.replaceAll('\\', '/');
const rule = GENERATED.find((r) => path.startsWith(r.dir) || path.includes(`/${r.dir}`));

// Exit 0 with no output is "no opinion": the normal permission flow decides.
if (!rule) process.exit(0);

const file = path.slice(path.lastIndexOf(rule.dir));
const output = {
  hookSpecificOutput: {
    hookEventName: 'PreToolUse',
    permissionDecision: 'deny',
    permissionDecisionReason:
      `${file} is generated from ${rule.source}. ` +
      `Change ${rule.source} instead, then run \`${rule.command}\` to regenerate it.`,
  },
};
writeSync(1, JSON.stringify(output) + '\n');

async function readStdin() {
  let data = '';
  for await (const chunk of process.stdin) data += chunk;
  return data;
}

// Exit 2 blocks the tool call. Exit 1 is a non-blocking error, so a guard that
// failed with exit 1 would let the edit through.
function fail(message) {
  writeSync(2, `guard-generated: ${message}\n`);
  process.exit(2);
}
