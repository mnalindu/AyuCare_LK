// SessionStart hook: whatever this prints becomes context, so every new session knows where work stopped.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { ROOT, git } from '../../tools/harness/lib.mjs';

const r = spawnSync(process.execPath, [path.join(ROOT, 'tools', 'harness', 'step.mjs'), 'status'], { cwd: ROOT, encoding: 'utf8' });
console.log('AyuCare mobile v3. Rules: AGENTS.md. Master prompt: docs/mobile/v3/MASTER_PROMPT.md');
console.log(r.stdout || r.stderr);
console.log('Last commits:');
console.log(git(['log', '--oneline', '-5'], { allowFail: true }) ?? '(no git history)');
