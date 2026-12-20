// Fast static rules that lint does not cover. Scans v3-relevant source only.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, toRel } from './lib.mjs';

const scope = process.argv[2] ?? 'mobile';
const roots = [];
if (scope === 'mobile' || scope === 'all') roots.push('mobile/src', 'mobile/__tests__');
if (scope === 'backend' || scope === 'all') roots.push('backend/src/mobile', 'backend/test/mobile');

const SRC = [
  [/\bconsole\.(log|info|debug)\(/, 'console output left in code'],
  [/@ts-ignore|@ts-expect-error|@ts-nocheck/, 'TypeScript check switched off'],
  [/(:|<|\bas)\s*any\b(?!\w)/, '`any` type'],
  [/(sk_live|sk_test|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY)/, 'possible secret'],
];
const MOBILE_ONLY = [
  [/['"`]http:\/\/(?!localhost)/, 'plain http URL'],
  [/\b(OpenAI|Anthropic|GEMINI|OPENAI)_?API_?KEY/i, 'AI provider key in the app'],
];
const TESTS = [
  [/\b(describe|it|test)\.(only|skip|todo)\b|\bx(it|describe)\(/, 'focused or skipped test'],
  [/expect\(true\)\.(toBe\(true\)|toBeTruthy\(\))/, 'empty assertion'],
];

const files = [];
const walk = (dir) => {
  if (!fs.existsSync(dir)) return;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(full);
    else if (/\.(ts|tsx)$/.test(e.name)) files.push(full);
  }
};
roots.forEach((r) => walk(path.join(ROOT, r)));

const problems = [];
for (const file of files) {
  const rel = toRel(file);
  const isTest = /__tests__|\/test\//.test(rel);
  const rules = isTest ? TESTS : rel.startsWith('mobile/') ? [...SRC, ...MOBILE_ONLY] : SRC;
  fs.readFileSync(file, 'utf8').split('\n').forEach((line, i) => {
    const code = line.trim();
    if (code.startsWith('//') || code.startsWith('*') || code.startsWith('/*')) return;
    for (const [re, why] of rules) if (re.test(line)) problems.push(`${rel}:${i + 1} ${why}`);
  });
}
if (problems.length) {
  console.error(`CODE CHECK FAILED (${problems.length})`);
  problems.slice(0, 40).forEach((p) => console.error(` - ${p}`));
  process.exit(1);
}
console.log(`Code check OK (${files.length} files).`);
