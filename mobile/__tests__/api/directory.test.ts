import AsyncStorage from '@react-native-async-storage/async-storage';

import { DIRECTORY_CACHE_KEY, getDirectory, resolveDirectorySource } from '@/api/directory';
import { sampleDirectory } from '@/config/directory.sample';
import { DirectorySchema } from '@/types';

const URL = 'https://directory.example.invalid/directory.json';

afterEach(async () => {
  jest.restoreAllMocks();
  await AsyncStorage.clear();
});

describe('hospital directory', () => {
  it('sample directory is valid, marked sample, has no contact details or logos', () => {
    expect(DirectorySchema.safeParse(sampleDirectory).success).toBe(true);
    for (const c of sampleDirectory.chains) expect(c.isSample).toBe(true);
    for (const b of sampleDirectory.branches) {
      expect(b.isSample).toBe(true);
      expect(b.contact).toBeNull();
      expect(b.apiBaseUrl).toMatch(/^https:\/\/[a-z.]+\.example\.invalid\/api\/v1$/);
    }
    expect(sampleDirectory.chains.map((c) => c.name)).toEqual(['Hemas Hospitals', 'Asiri Health']);
  });

  it('picks the source by build mode', () => {
    expect(resolveDirectorySource({ isDev: false, useMock: false, directoryUrl: '' })).toBe('none');
    expect(resolveDirectorySource({ isDev: true, useMock: false, directoryUrl: '' })).toBe('sample');
    expect(resolveDirectorySource({ isDev: true, useMock: true, directoryUrl: URL })).toBe('sample');
    expect(resolveDirectorySource({ isDev: false, useMock: false, directoryUrl: URL })).toBe('remote');
  });

  it('production build without a directory URL returns an empty directory (no sample names)', async () => {
    const fetchSpy = jest.spyOn(globalThis, 'fetch');
    const dir = await getDirectory({ isDev: false, useMock: false, directoryUrl: '' });
    expect(dir).toEqual({ chains: [], branches: [] });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('dev build uses the bundled sample', async () => {
    const dir = await getDirectory({ isDev: true, useMock: true, directoryUrl: '' });
    expect(dir.branches).toHaveLength(3);
  });

  it('remote directory is validated, cached, and used offline', async () => {
    const remote = { chains: [{ id: 'c1', name: 'Clinic One', shortName: 'One', isSample: false }], branches: [{ ...sampleDirectory.branches[0]!, chainId: 'c1', isSample: false }] };
    jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response(JSON.stringify(remote), { status: 200 }));
    const env = { isDev: false, useMock: false, directoryUrl: URL };
    expect((await getDirectory(env)).chains[0]!.name).toBe('Clinic One');
    await new Promise((r) => setTimeout(r, 0));
    expect(await AsyncStorage.getItem(DIRECTORY_CACHE_KEY)).toContain('Clinic One');
    jest.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new TypeError('offline'));
    expect((await getDirectory(env)).chains[0]!.name).toBe('Clinic One');
  });

  it('rejects an invalid remote directory when nothing is cached', async () => {
    jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response(JSON.stringify({ chains: 'x' }), { status: 200 }));
    await expect(getDirectory({ isDev: false, useMock: false, directoryUrl: URL })).rejects.toMatchObject({ code: 'INVALID_RESPONSE' });
  });
});
