// Self-test for scripts/hook-input.mjs: which dialect the PreToolUse hooks
// parse a shell call in, for each host, tool and platform. The platform is
// passed explicitly, so every case runs on any operating system.
// Run: node scripts/hook-input.test.mjs
import { dialectFor, hostOf } from './hook-input.mjs';
import { DIALECTS } from './shell-segments.mjs';

// Each entry: name, tool, host, platform, expected dialect (null when the tool is not a shell).
const dialects = [
  ['codex Bash call on Windows', 'Bash', 'codex', 'win32', DIALECTS.PowerShell],
  ['codex Bash call on Linux', 'Bash', 'codex', 'linux', DIALECTS.Bash],
  ['codex Bash call on macOS', 'Bash', 'codex', 'darwin', DIALECTS.Bash],
  ['codex PowerShell call on Windows', 'PowerShell', 'codex', 'win32', DIALECTS.PowerShell],
  ['no host, Bash call on Windows', 'Bash', undefined, 'win32', DIALECTS.Bash],
  ['claude host, Bash call on Windows', 'Bash', 'claude', 'win32', DIALECTS.Bash],
  ['no host, PowerShell call on Windows', 'PowerShell', undefined, 'win32', DIALECTS.PowerShell],
  ['codex non-shell tool', 'Read', 'codex', 'win32', null],
  ['inherited property as a tool name', 'constructor', 'codex', 'win32', null],
  ['non-string tool name', 42, 'codex', 'win32', null],
];
// Each entry: name, arguments, expected host.
const hosts = [
  ['host given', ['--host', 'codex'], 'codex'],
  ['host after another argument', ['--verbose', '--host', 'codex'], 'codex'],
  ['no arguments', [], undefined],
  ['host without a value', ['--host'], undefined],
];

let failures = 0;
for (const [name, tool, host, platform, expected] of dialects) {
  const actual = dialectFor(tool, host, platform);
  if (actual !== expected) { failures++; console.log('WRONG DIALECT:', name); }
}
for (const [name, args, expected] of hosts) {
  const actual = hostOf(args);
  if (actual !== expected) { failures++; console.log('WRONG HOST:', name, 'got', actual, 'expected', expected); }
}
console.log(`${dialects.length} dialect and ${hosts.length} host cases; failures: ${failures}`);
process.exit(failures === 0 ? 0 : 1);
