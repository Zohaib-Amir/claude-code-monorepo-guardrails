// Shared by the Vitest tests and `npm run demo:hooks`: finds the hook scripts
// through .claude/settings.json, loads sample payloads and spawns the hooks.
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const SETTINGS = join(ROOT, '.claude/settings.json');

export function readSettings() {
  return JSON.parse(readFileSync(SETTINGS, 'utf8'));
}

// The script path is taken from the command in .claude/settings.json, so the
// tests and the demo spawn the exact file Claude Code would run.
export function hookScript(event) {
  const command = readSettings().hooks[event][0].hooks[0].command;
  const match = /"\$\{CLAUDE_PROJECT_DIR\}"\/(\S+)/.exec(command);
  if (!match) throw new Error(`no script path in ${event} command: ${command}`);
  return join(ROOT, match[1]);
}

// Fixtures are hand-written to the documented hook input schema. They use
// $ROOT where Claude Code would send the absolute project path and $HOME for
// the user's home directory.
export function loadFixture(name, root = ROOT) {
  const text = readFileSync(join(ROOT, 'test/fixtures', name), 'utf8');
  const raw = (s) => JSON.stringify(s).slice(1, -1);
  return JSON.parse(text.replaceAll('$ROOT', raw(root)).replaceAll('$HOME', raw(homedir())));
}

export function runHook(event, stdin, projectDir = ROOT) {
  const result = spawnSync(process.execPath, [hookScript(event)], {
    input: typeof stdin === 'string' ? stdin : JSON.stringify(stdin),
    encoding: 'utf8',
    env: { ...process.env, CLAUDE_PROJECT_DIR: projectDir },
  });
  return { code: result.status, stdout: result.stdout, stderr: result.stderr };
}

// Copies the workspaces to .scratch/ so a PostToolUse case can apply a real
// edit without touching this checkout. Inside the repo, the copy still
// resolves typescript and @notes/contract from the root node_modules.
export function scratchCopy() {
  mkdirSync(join(ROOT, '.scratch'), { recursive: true });
  const dir = mkdtempSync(join(ROOT, '.scratch', 'copy-'));
  const filter = (src) => basename(src) !== 'node_modules';
  for (const entry of ['tsconfig.base.json', 'apps', 'services', 'packages']) {
    cpSync(join(ROOT, entry), join(dir, entry), { recursive: true, filter });
  }
  return dir;
}

// What Claude Code's Edit tool does with old_string and new_string.
export function applyEdit({ file_path, old_string, new_string }) {
  const text = readFileSync(file_path, 'utf8');
  if (!text.includes(old_string)) throw new Error(`old_string not found in ${file_path}`);
  writeFileSync(file_path, text.replace(old_string, () => new_string));
}
