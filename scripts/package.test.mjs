// Self-test for the plugin packaging: the Claude Code and Codex manifests carry
// the same version, since each host's update check compares its own manifest,
// and the Codex hooks file registers the same PreToolUse scripts as the Claude
// Code one, each with --host codex so the hooks parse a Codex shell call in the
// dialect Codex runs it in. Run: node scripts/package.test.mjs
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const readJson = path => JSON.parse(readFileSync(join(root, path), 'utf8'));
const claude = readJson('.claude-plugin/plugin.json');
const codex = readJson('.codex-plugin/plugin.json');
const SCRIPT = /^node "\$\{CLAUDE_PLUGIN_ROOT\}\/(scripts\/[a-z-]+\.mjs)"(.*)$/;

let failures = 0;
const fail = (...message) => { failures++; console.log(...message); };

// The scripts a hooks file registers for PreToolUse, each with the arguments its command passes.
const preToolUse = path => readJson(path).hooks.PreToolUse.flatMap(group => group.hooks).map(hook => {
  const match = SCRIPT.exec(hook.command);
  if (!match) fail('UNEXPECTED COMMAND SHAPE:', path, JSON.stringify(hook.command));

  return match ? { script: match[1], args: match[2].trim() } : { script: hook.command, args: '' };
});

if (claude.version !== codex.version) fail('VERSION MISMATCH: .claude-plugin', claude.version, '.codex-plugin', codex.version);
if (claude.name !== codex.name) fail('NAME MISMATCH: .claude-plugin', claude.name, '.codex-plugin', codex.name);
if (codex.hooks !== './hooks/codex.json') fail('CODEX MANIFEST HOOKS PATH:', JSON.stringify(codex.hooks));

const claudeHooks = preToolUse('hooks/hooks.json');
const codexHooks = preToolUse('hooks/codex.json');
for (const { script, args } of claudeHooks) if (args !== '') fail('CLAUDE HOOK WITH ARGUMENTS:', script, args);
for (const { script, args } of codexHooks) if (args !== '--host codex') fail('CODEX HOOK WITHOUT --host codex:', script, JSON.stringify(args));
for (const { script } of [...claudeHooks, ...codexHooks]) if (!existsSync(join(root, script))) fail('MISSING SCRIPT:', script);
const claudeScripts = claudeHooks.map(hook => hook.script).join(',');
const codexScripts = codexHooks.map(hook => hook.script).join(',');
if (claudeScripts !== codexScripts) fail('PRETOOLUSE SCRIPTS DIFFER: claude', claudeScripts, 'codex', codexScripts);

console.log(`${claudeHooks.length} Claude Code and ${codexHooks.length} Codex PreToolUse hooks checked; failures: ${failures}`);
process.exit(failures === 0 ? 0 : 1);
