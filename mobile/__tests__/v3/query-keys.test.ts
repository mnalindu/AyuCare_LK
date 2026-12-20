import { queryKeys } from '@/api/queryKeys';

/** Every key function of a nested key object, with its path as name. */
function keyFunctions(node: object, trail = ''): [string, (...args: string[]) => readonly unknown[]][] {
  return Object.entries(node).flatMap(([name, value]): [string, (...args: string[]) => readonly unknown[]][] => {
    if (typeof value === 'function') return [[`${trail}${name}`, value as (...args: string[]) => readonly unknown[]]];
    return value !== null && typeof value === 'object' && !Array.isArray(value) ? keyFunctions(value as object, `${trail}${name}.`) : [];
  });
}

const AREAS = ['hospital', 'records', 'pharmacy', 'bills', 'notifications', 'family', 'privacy', 'tracker'] as const;

describe('query keys of the new areas', () => {
  it('there is a group for every new area', () => {
    for (const area of AREAS) expect({ area, keys: keyFunctions(queryKeys[area]).length > 0 }).toEqual({ area, keys: true });
  });

  it("every key starts with ['patient', branchId, area]", () => {
    for (const area of AREAS) {
      for (const [name, key] of keyFunctions(queryKeys[area])) {
        expect({ name: `${area}.${name}`, start: key('branch-x', 'a', 'b', 'c').slice(0, 3) }).toEqual({
          name: `${area}.${name}`,
          start: ['patient', 'branch-x', area],
        });
      }
    }
  });

  it('no two keys are the same', () => {
    const all = AREAS.flatMap((area) => keyFunctions(queryKeys[area]).map(([, key]) => JSON.stringify(key('branch-x', 'a', 'b', 'c'))));
    expect(new Set(all).size).toBe(all.length);
  });

  it('nothing outside the directory and public data is without the patient prefix', () => {
    const others = Object.keys(queryKeys).filter((k) => !['directory', 'public', 'patient', ...AREAS].includes(k));
    expect(others).toEqual([]);
  });
});
