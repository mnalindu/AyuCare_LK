import type { Directory } from '@/types';

/**
 * Bundled sample directory, used only in development or mock mode (see `src/api/directory.ts`).
 *
 * Real hospital names are sample configuration; replace with the hospital's approved details when
 * onboarding. They are not confirmed partners: every entry is `isSample: true`, has no logo,
 * `contact: null` (no invented addresses or phone numbers) and a placeholder `.invalid` API URL.
 */
export const sampleDirectory: Directory = {
  chains: [
    { id: 'hemas', name: 'Hemas Hospitals', shortName: 'Hemas', isSample: true },
    { id: 'asiri', name: 'Asiri Health', shortName: 'Asiri', isSample: true },
  ],
  branches: [
    {
      id: 'hemas-thalawathugoda',
      chainId: 'hemas',
      name: 'Thalawathugoda',
      city: 'Thalawathugoda',
      apiBaseUrl: 'https://thalawathugoda.hemas.example.invalid/api/v1',
      services: ['General consultation', 'Specialist channelling'],
      contact: null,
      isActive: true,
      isSample: true,
    },
    {
      id: 'hemas-wattala',
      chainId: 'hemas',
      name: 'Wattala',
      city: 'Wattala',
      apiBaseUrl: 'https://wattala.hemas.example.invalid/api/v1',
      services: ['General consultation', 'Specialist channelling'],
      contact: null,
      isActive: true,
      isSample: true,
    },
    {
      id: 'asiri-narahenpita',
      chainId: 'asiri',
      name: 'Narahenpita',
      city: 'Narahenpita',
      apiBaseUrl: 'https://narahenpita.asiri.example.invalid/api/v1',
      services: ['General consultation', 'Specialist channelling'],
      contact: null,
      isActive: true,
      isSample: true,
    },
  ],
};
