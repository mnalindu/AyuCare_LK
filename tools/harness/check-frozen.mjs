// Compares the working tree with the baseline tag and fails if an approved (frozen) file changed
// without a step that is allowed to change it. Second safety net behind .claude/hooks/guard.mjs.
import { blockedReason, git, matchesAny, readJson, readState, FEATURES, FROZEN, tagExists } from './lib.mjs';

const frozen = readJson(FROZEN);
if (!tagExists(frozen.baselineTag)) {
  console.error(`Tag ${frozen.baselineTag} is missing. Run step S00 first.`);
  process.exit(1);
}
const done = readJson(FEATURES).steps.filter((s) => s.status === 'done').map((s) => s.id);
const active = readState().active;
const ids = active ? [...done, active] : done;

const changed = new Set();
const add = (text) => (text ?? '').split('\n').map((l) => l.trim()).filter(Boolean).forEach((f) => changed.add(f));
add(git(['-c', 'core.quotepath=off', 'diff', '--name-only', '--no-renames', frozen.baselineTag]));
add(git(['-c', 'core.quotepath=off', 'ls-files', '--others', '--exclude-standard']));

// The backend team's own commits (merged in step B00) are not v3 edits: compare their files with that merge.
const teamUntouched = new Set();
if (tagExists(frozen.backendBaselineTag)) {
  const since = new Set((git(['-c', 'core.quotepath=off', 'diff', '--name-only', '--no-renames', frozen.backendBaselineTag]) ?? '').split('\n').map((l) => l.trim()));
  for (const f of changed) if (!f.startsWith('mobile/') && !since.has(f)) teamUntouched.add(f);
}

const problems = [];
for (const file of changed) {
  if (teamUntouched.has(file)) continue;
  if (matchesAny(file, frozen.harness)) continue;
  const reason = blockedReason(file, ids, frozen);
  if (reason) problems.push(reason);
}
if (problems.length) {
  console.error(`FROZEN CHECK FAILED (${problems.length})`);
  problems.forEach((p) => console.error(` - ${p}`));
  console.error(`Restore a file with: git checkout ${frozen.baselineTag} -- <file>   (backend files: ${frozen.backendBaselineTag})`);
  process.exit(1);
}
console.log(`Frozen check OK (${changed.size} changed files reviewed).`);
