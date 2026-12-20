// The gate. Usage: node tools/harness/gate.mjs [mobile|backend|all]
// Runs every check in order and stops at the first failure.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { ROOT } from './lib.mjs';

const scope = process.argv[2] ?? 'mobile';
if (!['mobile', 'backend', 'all'].includes(scope)) {
  console.error('Use: mobile | backend | all');
  process.exit(2);
}
const node = (script, ...args) => ({ name: script, cmd: process.execPath, args: [path.join(ROOT, 'tools', 'harness', script), ...args], cwd: ROOT, shell: false });
// npx / npm are .cmd files on Windows, so they need a shell. Arguments here are fixed strings.
const sh = (name, command, dir) => ({ name, cmd: command, args: [], cwd: path.join(ROOT, dir), shell: true });

const steps = [node('validate.mjs'), node('check-frozen.mjs'), node('check-code.mjs', scope)];
if (scope !== 'backend') {
  steps.push(sh('mobile typecheck', 'npx tsc --noEmit', 'mobile'), sh('mobile lint', 'npx expo lint', 'mobile'), sh('mobile tests', 'npx jest --ci', 'mobile'));
}
if (scope !== 'mobile') {
  for (const s of ['db:validate', 'format:check', 'lint', 'typecheck', 'test', 'build']) steps.push(sh(`backend ${s}`, `npm run ${s}`, 'backend'));
}
for (const s of steps) {
  console.log(`\n=== ${s.name}`);
  const r = spawnSync(s.cmd, s.args, { cwd: s.cwd, shell: s.shell, stdio: 'inherit', env: { ...process.env, CI: '1' } });
  if (r.status !== 0) {
    console.error(`\nGATE RED at: ${s.name}`);
    process.exit(1);
  }
}
console.log(`\nGATE GREEN (${scope})`);
