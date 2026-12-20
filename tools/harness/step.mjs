// The only way to change progress. Usage:
//   node tools/harness/step.mjs status
//   node tools/harness/step.mjs next
//   node tools/harness/step.mjs start F05
//   node tools/harness/step.mjs pass F05.2 "mobile/__tests__/records/visits.test.tsx::shows only signed visits"
//   node tools/harness/step.mjs done F05           (runs the gate first)
//   node tools/harness/step.mjs block F05 "reason"
//   node tools/harness/step.mjs owner F05.9 "owner confirmed on phone, 2026-12-22"   (only after the owner says so in chat)
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { FEATURES, ROOT, STATE, readJson, readState, writeJson } from './lib.mjs';

const [cmd = 'status', id, ...rest] = process.argv.slice(2);
const note = rest.join(' ').trim();
const list = readJson(FEATURES);
const state = readState();
const step = (x) => list.steps.find((s) => s.id === x);
const fail = (m) => {
  console.error(m);
  process.exit(1);
};
const save = () => {
  writeJson(FEATURES, list);
  writeJson(STATE, state);
};
const isDone = (x) => step(x)?.status === 'done';
const ready = (s) => s.status === 'todo' && s.dependsOn.every(isDone);
const nextStep = () => list.steps.find(ready);
const print = (s) => {
  console.log(`${s.id}  ${s.title}   [${s.status}] gate=${s.gate}`);
  console.log(`Read: ${s.read.join(', ')}`);
  for (const a of s.acceptance) console.log(`  ${a.passes ? '[x]' : '[ ]'} ${a.id} (${a.verify}) ${a.text}`);
};

if (cmd === 'status') {
  const count = (st) => list.steps.filter((s) => s.status === st).length;
  console.log(`Steps: ${count('done')} done, ${count('active')} active, ${count('blocked')} blocked, ${count('todo')} to do (of ${list.steps.length})`);
  for (const s of list.steps) {
    const auto = s.acceptance.filter((a) => a.verify !== 'phone');
    const phone = s.acceptance.filter((a) => a.verify === 'phone');
    const phoneText = phone.length ? `, phone ${phone.filter((a) => a.passes).length}/${phone.length}` : '';
    console.log(`${{ done: '[x]', active: '[>]', blocked: '[!]', todo: '[ ]' }[s.status]} ${s.id} ${s.title} (${auto.filter((a) => a.passes).length}/${auto.length}${phoneText})${s.blockedReason ? ` BLOCKED: ${s.blockedReason}` : ''}`);
  }
  const n = state.active ? step(state.active) : nextStep();
  console.log(n ? `\n${state.active ? 'Continue' : 'Next'}: ${n.id} ${n.title}` : '\nNo step is ready.');
} else if (cmd === 'next') {
  const n = state.active ? step(state.active) : nextStep();
  if (!n) fail('No step is ready. See: node tools/harness/step.mjs status');
  print(n);
} else if (cmd === 'start') {
  const s = step(id) ?? fail(`Unknown step ${id}`);
  if (state.active && state.active !== id) fail(`${state.active} is still active. Finish or block it first.`);
  if (s.status === 'done') fail(`${id} is already done.`);
  const missing = s.dependsOn.filter((d) => !isDone(d));
  if (missing.length) fail(`${id} needs these first: ${missing.join(', ')}`);
  s.status = 'active';
  delete s.blockedReason;
  state.active = id;
  save();
  print(s);
} else if (cmd === 'pass' || cmd === 'owner') {
  const s = list.steps.find((x) => x.acceptance.some((a) => a.id === id)) ?? fail(`Unknown check ${id}`);
  const a = s.acceptance.find((x) => x.id === id);
  if (!note) fail('Evidence is required.');
  if (cmd === 'owner') {
    if (a.verify !== 'phone') fail(`${id} is not a phone check.`);
  } else {
    if (a.verify === 'phone') fail(`${id} must be confirmed by the owner on a real phone.`);
    if (state.active !== s.id) fail(`${s.id} is not the active step.`);
    if (a.verify === 'test') {
      const [file, name] = note.split('::').map((x) => x?.trim());
      const full = path.join(ROOT, file ?? '');
      if (!file || !name || !/\.(test|spec)\.tsx?$/.test(file) || !fs.existsSync(full)) fail('Evidence must be "<existing test file>::<test name>".');
      if (!fs.readFileSync(full, 'utf8').includes(name)) fail(`"${name}" was not found in ${file}.`);
    }
  }
  a.passes = true;
  a.evidence = note;
  save();
  console.log(`Recorded ${id}.`);
} else if (cmd === 'done') {
  const s = step(id) ?? fail(`Unknown step ${id}`);
  if (state.active !== id) fail(`${id} is not the active step.`);
  const open = s.acceptance.filter((a) => a.verify !== 'phone' && !a.passes);
  if (open.length) fail(`Open checks: ${open.map((a) => a.id).join(', ')}`);
  const r = spawnSync(process.execPath, [path.join(ROOT, 'tools', 'harness', 'gate.mjs'), s.gate], { cwd: ROOT, stdio: 'inherit' });
  if (r.status !== 0) fail(`${id} is not done: the gate is red.`);
  s.status = 'done';
  s.completedAt = new Date().toISOString();
  state.active = null;
  state.history.push({ step: id, at: s.completedAt });
  save();
  const n = nextStep();
  console.log(`${id} done. ${n ? `Next: ${n.id} ${n.title}` : 'No further step is ready.'}`);
} else if (cmd === 'block') {
  const s = step(id) ?? fail(`Unknown step ${id}`);
  if (!note) fail('Give the reason.');
  if (s.status === 'done') fail(`${id} is already done.`);
  s.status = 'blocked';
  s.blockedReason = note;
  if (state.active === id) state.active = null;
  save();
  console.log(`${id} blocked: ${note}`);
} else fail('Commands: status | next | start | pass | done | block | owner');
