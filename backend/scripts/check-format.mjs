import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import console from 'node:console';
import process from 'node:process';

const roots = ['src', 'scripts', 'test', 'prisma'];
const extensions = /\.(ts|mjs|json|prisma|sql|toml)$/;
const files = ['package.json', 'prisma.config.ts', 'eslint.config.mjs', 'tsconfig.json', 'tsconfig.build.json'];

async function visit(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== 'generated') await visit(path);
    } else if (extensions.test(entry.name)) files.push(path);
  }
}

for (const root of roots) await visit(root);
const failures = [];
for (const file of files) {
  const contents = await readFile(file, 'utf8');
  if (!contents.endsWith('\n')) failures.push(`${file}: missing final newline`);
  if (/[^\S\r\n]+(?:\r?\n|$)/m.test(contents)) failures.push(`${file}: trailing whitespace`);
}
if (failures.length) {
  console.error(failures.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`Format check passed (${files.length} backend files).`);
}
