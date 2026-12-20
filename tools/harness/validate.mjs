// Checks that feature_list.json is well formed and that nobody removed or reworded a requirement.
import { FEATURES, FROZEN, git, readJson, tagExists } from './lib.mjs';

const list = readJson(FEATURES);
const problems = [];
const ids = new Set();
const checks = new Set();
for (const s of list.steps) {
  if (ids.has(s.id)) problems.push(`duplicate step ${s.id}`);
  for (const d of s.dependsOn) if (!ids.has(d)) problems.push(`${s.id} depends on ${d}, which is missing or comes later`);
  ids.add(s.id);
  if (!s.acceptance.length) problems.push(`${s.id} has no acceptance checks`);
  for (const a of s.acceptance) {
    if (checks.has(a.id)) problems.push(`duplicate check ${a.id}`);
    checks.add(a.id);
    if (!['test', 'review', 'phone'].includes(a.verify)) problems.push(`${a.id}: unknown verify type`);
    if (a.passes && !a.evidence) problems.push(`${a.id} is marked passed without evidence`);
  }
  if (s.status === 'done' && s.acceptance.some((a) => a.verify !== 'phone' && !a.passes)) problems.push(`${s.id} is done but has open checks`);
}
// Wording is fixed at the baseline. Only status, passes and evidence may change.
const { baselineTag } = readJson(FROZEN);
if (tagExists(baselineTag)) {
  const before = git(['show', `${baselineTag}:docs/mobile/v3/feature_list.json`], { allowFail: true });
  if (before) {
    const now = new Map(list.steps.flatMap((s) => s.acceptance.map((a) => [a.id, a.text])));
    for (const s of JSON.parse(before).steps) for (const a of s.acceptance) if (now.get(a.id) !== a.text) problems.push(`${a.id} was removed or reworded`);
  }
}
if (problems.length) {
  console.error(`FEATURE LIST INVALID (${problems.length})`);
  problems.forEach((p) => console.error(` - ${p}`));
  process.exit(1);
}
console.log(`Feature list OK (${list.steps.length} steps, ${checks.size} checks).`);
