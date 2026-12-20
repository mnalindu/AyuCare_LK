// Shared helpers for the AyuCare v3 harness. Plain Node (18+), no packages. Works on Windows, macOS and Linux.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const V3 = path.join(ROOT, 'docs', 'mobile', 'v3');
export const FEATURES = path.join(V3, 'feature_list.json');
export const FROZEN = path.join(V3, 'frozen.json');
export const STATE = path.join(V3, 'state.json');

export const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
export const writeJson = (file, value) => fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);

export function readState() {
  if (!fs.existsSync(STATE)) return { active: null, history: [] };
  return readJson(STATE);
}

/** Forward slashes, relative to the repo root. Null when the path is outside the repo. */
export function toRel(file, root = ROOT) {
  const rel = path.relative(root, path.resolve(root, file));
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) return null;
  return rel.split(path.sep).join('/');
}

/** Tiny glob: `**` = any depth, `*` = within one folder. Case-insensitive because Windows paths are. */
export function globToRegExp(glob) {
  let out = '';
  for (let i = 0; i < glob.length; i += 1) {
    const c = glob[i];
    if (c === '*' && glob[i + 1] === '*') {
      out += '.*';
      i += 1;
    } else if (c === '*') out += '[^/]*';
    else out += c.replace(/[.+?^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp(`^${out}$`, 'i');
}
export const matchesAny = (rel, globs = []) => globs.some((g) => globToRegExp(g).test(rel));

export function git(args, { allowFail = false } = {}) {
  try {
    return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (error) {
    if (allowFail) return null;
    throw error;
  }
}

export const tagExists = (tag) => git(['rev-parse', '-q', '--verify', `refs/tags/${tag}`], { allowFail: true }) !== null;
export const existedAt = (tag, rel) => git(['cat-file', '-e', `${tag}:${rel}`], { allowFail: true }) !== null;

/**
 * Decides whether a step may change `rel`. Returns null when allowed, or the reason when not.
 * `stepIds` = the steps whose exceptions count (the active step; for the gate also the finished ones).
 */
export function blockedReason(rel, stepIds, frozen = readJson(FROZEN)) {
  if (matchesAny(rel, frozen.forbidden)) return `"${rel}" belongs to the staff web app. v3 never edits it.`;
  if (matchesAny(rel, frozen.backend)) {
    if (!stepIds.some((id) => /^[BI]\d/.test(id))) return `"${rel}" is backend code. Only B and I steps may change it.`;
    if (matchesAny(rel, frozen.backendOwned) && !matchesAny(rel, frozen.backendAllowedEdits)) {
      return `"${rel}" is owned by the backend team. Add new code under backend/src/mobile/ instead, or ask the owner.`;
    }
    return null;
  }
  const isFrozen = matchesAny(rel, frozen.frozen);
  const isOldTest = matchesAny(rel, frozen.existingTests) && tagExists(frozen.baselineTag) && existedAt(frozen.baselineTag, rel);
  if (!isFrozen && !isOldTest) return null;
  if (stepIds.some((id) => matchesAny(rel, frozen.exceptions[id]))) return null;
  return isFrozen
    ? `"${rel}" is frozen (approved design). No step you are working on lists it in docs/mobile/v3/frozen.json. Put new work in a new file, or ask the owner.`
    : `"${rel}" is an existing test. Fix the code, not the test. If the test is truly outdated, ask the owner.`;
}
