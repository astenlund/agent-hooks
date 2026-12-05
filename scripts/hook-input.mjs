// Shared input handling for the PreToolUse hooks: reads the tool envelope from
// stdin and chooses the dialect in which the hooks parse the command. Codex runs
// each hook with --host codex, through the registration in hooks/codex.json.
// Codex names every shell call Bash, but on Windows it runs each call through
// PowerShell, so a Codex call on Windows is parsed as PowerShell.
import { readFileSync } from 'node:fs';
import { DIALECTS } from './shell-segments.mjs';

// The value that follows --host in the hook's arguments, if any.
export const hostOf = argv => {
  const index = argv.indexOf('--host');

  return index >= 0 ? argv[index + 1] : undefined;
};

// The dialect of a shell call from the named tool, or null when the tool is not a shell.
export function dialectFor(tool, host, platform = process.platform) {
  if (typeof tool !== 'string' || !Object.hasOwn(DIALECTS, tool)) return null;
  if (host === 'codex' && tool === 'Bash' && platform === 'win32') return DIALECTS.PowerShell;

  return DIALECTS[tool];
}

// The command and its dialect, or null when the envelope is malformed or comes from a tool that is not a shell.
export function readShellCall(argv = process.argv.slice(2)) {
  let input;
  try { input = JSON.parse(readFileSync(0, 'utf8')); } catch { return null; } // fail-open on an unexpected envelope
  const dialect = dialectFor(input?.tool_name, hostOf(argv));

  return dialect ? { command: input.tool_input?.command, dialect } : null;
}
