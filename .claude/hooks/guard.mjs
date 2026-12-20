// PreToolUse hook: stops edits to approved screens, secrets and other people's code before they happen.
// Exit 2 = blocked; the text on stderr tells Claude why. Keep this file free of dependencies.
import { blockedReason, matchesAny, readJson, readState, toRel, FROZEN, ROOT } from '../../tools/harness/lib.mjs';

const block = (reason) => {
  process.stderr.write(`Blocked by the AyuCare harness: ${reason}\n`);
  process.exit(2);
};

let raw = '';
for await (const chunk of process.stdin) raw += chunk;
let event;
try {
  event = JSON.parse(raw);
} catch {
  process.exit(0);
}
const input = event.tool_input ?? {};
const SECRET_FILE = /(^|[\\/])\.env(?!\.example$|\.docker\.example$)(\.[\w.-]+)?$/i;

if (['Edit', 'Write', 'MultiEdit', 'NotebookEdit', 'Read'].includes(event.tool_name)) {
  const file = input.file_path ?? input.notebook_path;
  if (!file) process.exit(0);
  if (SECRET_FILE.test(file)) block('.env files hold secrets. Ask the owner to edit them.');
  if (event.tool_name === 'Read') process.exit(0);
  const rel = toRel(file, ROOT);
  if (!rel) process.exit(0);
  const frozen = readJson(FROZEN);
  if (matchesAny(rel, frozen.locked)) block(`"${rel}" is part of the harness. Use "node tools/harness/step.mjs" to record progress.`);
  const active = readState().active;
  const reason = blockedReason(rel, active ? [active] : [], frozen);
  if (reason) block(`${reason} Active step: ${active ?? 'none'}.`);
}

if (['Bash', 'PowerShell'].includes(event.tool_name)) {
  const cmd = String(input.command ?? '');
  const rules = [
    [/\bgit(\s+-[cC]\s+\S+|\s+-\S+)*\s+push\b/, 'the owner pushes, not the agent.'],
    [/\bgit(\s+-[cC]\s+\S+|\s+-\S+)*\s+(reset\s+.*--hard\b|clean\s+-\w*f)/, 'this can destroy work.'],
    [/--no-verify\b/, 'checks must not be skipped.'],
    [/\bprisma\s+migrate\s+reset\b|\bprisma\s+db\s+push\b|--force-reset\b/, 'this can wipe a database. Use a new additive migration.'],
    [/\bdocker\s+compose\b.*\bdown\b.*(\s-v\b|--volumes)/, 'this deletes the database volume.'],
    [/\brm\s+-\w*r\w*f|\brm\s+-\w*f\w*r|Remove-Item\b.*-Recurse/i, 'use "git rm" for tracked files.'],
    [/\b(cat|type|more|less|head|tail|Get-Content|gc)\b[^|;&]*\.env(?!\.example|\.docker\.example)\b/i, '.env files hold secrets.'],
    [/\bgit\s+tag\s+(-d|-f|--delete|--force)\b/, 'the baseline tags must not move.'],
  ];
  for (const [re, why] of rules) if (re.test(cmd)) block(why);
}
process.exit(0);
