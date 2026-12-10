import { fireEvent, screen } from '@testing-library/react-native';
import * as WebBrowser from 'expo-web-browser';

import CreditsScreen from '@/app/credits';
import { credits } from '@/config/credits';
import { bundledMediaFiles, heroImages, sectionImages, videos, type MediaImage } from '@/config/media';

import { renderWithProviders } from '../render';

jest.mock('expo-web-browser', () => ({
  openBrowserAsync: jest.fn(async () => ({ type: 'opened' })),
}));

function expectImageDefined(img: MediaImage) {
  expect(img).toBeDefined();
  expect(img.file).toMatch(/\.jpg$/);
  if (img.kind === 'image') expect(img.source).toBeDefined();
  else expect(img.tone).toBeDefined();
}

describe('media index', () => {
  it('has 6 hero images and every entry is defined', () => {
    expect(heroImages).toHaveLength(6);
    heroImages.forEach(expectImageDefined);
  });

  it('has 6 section images and every entry is defined', () => {
    const entries = Object.values(sectionImages);
    expect(entries).toHaveLength(6);
    entries.forEach(expectImageDefined);
  });

  it('defines every video with a poster', () => {
    const entries = Object.values(videos);
    expect(entries.length).toBeGreaterThanOrEqual(1);
    entries.forEach((v) => {
      expect(v.file).toMatch(/\.mp4$/);
      if (v.kind === 'video') expect(v.source).toBeDefined();
      expectImageDefined(v.poster);
    });
  });
});

describe('credits', () => {
  it('every credits entry has a file that media.ts references, and every bundled file is credited', () => {
    const bundled = new Set(bundledMediaFiles());
    const credited = credits.map((c) => c.file);
    credited.forEach((file) => expect(bundled.has(file)).toBe(true));
    bundled.forEach((file) => expect(credited).toContain(file));
    expect(new Set(credited).size).toBe(credited.length);
  });

  it('every entry has an author, a source page on Unsplash or Pexels and the download date', () => {
    credits.forEach((c) => {
      expect(c.author.trim().length).toBeGreaterThan(0);
      expect(c.sourceUrl).toMatch(/^https:\/\/(unsplash\.com|www\.pexels\.com)\//);
      expect(c.license).toBe(c.sourceUrl.includes('unsplash.com') ? 'Unsplash License' : 'Pexels License');
      expect(c.downloaded).toBe('2026-12-11');
    });
  });

  it('renders each entry and opens its source page', async () => {
    const first = credits[0]!;
    await renderWithProviders(<CreditsScreen />);
    credits.forEach((c) => {
      expect(screen.getByTestId(`credit-${c.file}`)).toBeTruthy();
    });
    expect(screen.getAllByText(`By ${first.author}`).length).toBeGreaterThan(0);
    fireEvent.press(screen.getByTestId(`credit-${first.file}`));
    expect(WebBrowser.openBrowserAsync).toHaveBeenCalledWith(first.sourceUrl);
  });

  it('renders in dark mode with an accessible label per entry', async () => {
    const second = credits[1]!;
    await renderWithProviders(<CreditsScreen />, undefined, 'dark');
    expect(screen.getByLabelText(`Open source page for ${second.subject} by ${second.author}`)).toBeTruthy();
    expect(screen.getByLabelText('Read the Pexels License')).toBeTruthy();
  });
});
