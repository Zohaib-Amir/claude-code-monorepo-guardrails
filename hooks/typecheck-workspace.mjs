#!/usr/bin/env node
// PostToolUse hook for Edit|Write. Runs `tsc --noEmit` on the one workspace
// that contains the edited file. If it fails, the first few errors go back to
// Claude as {"decision": "block", "reason": ...}. A clean edit prints nothing.
// Input and output follow https://code.claude.com/docs/en/hooks
// (checked against Claude Code 2.1.291).
import { spawnSync } from 'node:child_process';
import { existsSync, writeSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';

const MAX_ERRORS = 5;
const MAX_LINE = 300;
const TS_FILE = /\.[cm]?tsx?$/;

let input;
try {
  input = JSON.parse(await readStdin());
} catch {
  fail('stdin is not valid JSON');
}
const filePath = input?.tool_input?.file_path;
if (typeof filePath !== 'string' || filePath === '') fail('tool_input.file_path is missing');
if (!TS_FILE.test(filePath)) process.exit(0);

const root = resolve(process.env.CLAUDE_PROJECT_DIR || input.cwd || '.');
const workspace = findWorkspace(resolve(root, filePath));
if (!workspace) process.exit(0);

const run = spawnSync(process.execPath, [findTsc(workspace), '--noEmit', '--pretty', 'false', '-p', 'tsconfig.json'], {
  cwd: workspace,
  encoding: 'utf8',
});
if (run.error) {
  writeSync(2, `typecheck-workspace: could not run tsc: ${run.error.message}\n`);
  process.exit(1);
}
if (run.status === 0) process.exit(0);

// tsc prints "src/a.ts(3,7): error TS2322: ..." with paths relative to the
// workspace. Rewrite them as project-relative file:line:col.
const lines = `${run.stdout}\n${run.stderr}`.split(/\r?\n/).filter((l) => l.trim());
const errors = lines.filter((l) => /\berror TS\d+:/.test(l)).map(formatError);
const found = errors.length > 0 ? errors : lines;
const shown = found.slice(0, MAX_ERRORS).map((l) => (l.length > MAX_LINE ? `${l.slice(0, MAX_LINE)}...` : l));

const count = `${found.length} error${found.length === 1 ? '' : 's'}`;
const more = found.length > shown.length ? `, showing the first ${shown.length}` : '';
const header = `tsc --noEmit in ${toPosix(relative(root, workspace))} reported ${count}${more}:`;
writeSync(1, JSON.stringify({ decision: 'block', reason: [header, ...shown].join('\n') }) + '\n');

function formatError(line) {
  const m = /^(.+)\((\d+),(\d+)\): error (TS\d+): (.*)$/.exec(line.trim());
  if (!m) return line.trim();
  const [, file, row, col, code, message] = m;
  return `${toPosix(relative(root, resolve(workspace, file)))}:${row}:${col} ${code} ${message}`;
}

// Nearest folder above the file with both package.json and tsconfig.json,
// without leaving the project. The repo root has no tsconfig.json.
function findWorkspace(file) {
  for (let dir = dirname(file); isInside(dir); dir = dirname(dir)) {
    if (existsSync(join(dir, 'package.json')) && existsSync(join(dir, 'tsconfig.json'))) return dir;
    if (dir === dirname(dir)) break;
  }
  return null;
}

function isInside(dir) {
  const rel = relative(root, dir);
  return !rel.startsWith('..') && !isAbsolute(rel);
}

// Use the TypeScript the workspace resolves. Its package "exports" do not
// expose bin/, so go through package.json.
function findTsc(dir) {
  const require = createRequire(join(dir, 'package.json'));
  const pkgFile = require.resolve('typescript/package.json');
  return join(dirname(pkgFile), require(pkgFile).bin.tsc);
}

function toPosix(p) { return p.replaceAll('\\', '/'); }

async function readStdin() {
  let data = '';
  for await (const chunk of process.stdin) data += chunk;
  return data;
}

// Exit 2 shows stderr to Claude; exit 1 would only be a non-blocking error.
function fail(message) {
  writeSync(2, `typecheck-workspace: ${message}\n`);
  process.exit(2);
}
