/**
 * One typed index of every bundled photo and video (V3).
 * Only files that exist in `mobile/assets` are `require()`d here. A slot without a file uses a
 * `placeholder` entry so consumers can render a theme gradient instead and never break.
 * Sources and authors: `src/config/credits.ts` and `assets/CREDITS.md`.
 */

/** Metro asset module id (what `require('./x.jpg')` returns). */
export type AssetModule = number;

export type PlaceholderTone = 'primary' | 'accent' | 'neutral';

export type MediaImage =
  | { kind: 'image'; file: string; source: AssetModule }
  | { kind: 'placeholder'; file: string; tone: PlaceholderTone };

export type MediaVideo =
  | { kind: 'video'; file: string; source: AssetModule; poster: MediaImage }
  | { kind: 'placeholder'; file: string; poster: MediaImage };

export const heroImages: readonly MediaImage[] = [
  { kind: 'image', file: 'images/hero/hero-01.jpg', source: require('../../assets/images/hero/hero-01.jpg') },
  { kind: 'image', file: 'images/hero/hero-02.jpg', source: require('../../assets/images/hero/hero-02.jpg') },
  { kind: 'image', file: 'images/hero/hero-03.jpg', source: require('../../assets/images/hero/hero-03.jpg') },
  { kind: 'image', file: 'images/hero/hero-04.jpg', source: require('../../assets/images/hero/hero-04.jpg') },
  { kind: 'image', file: 'images/hero/hero-05.jpg', source: require('../../assets/images/hero/hero-05.jpg') },
  { kind: 'image', file: 'images/hero/hero-06.jpg', source: require('../../assets/images/hero/hero-06.jpg') },
];

export type SectionImageName =
  | 'friendlyNurse'
  | 'hospitalCorridor'
  | 'stethoscopeDetail'
  | 'seniorCare'
  | 'doctorCheckup'
  | 'waitingArea';

export const sectionImages: Readonly<Record<SectionImageName, MediaImage>> = {
  friendlyNurse: {
    kind: 'image',
    file: 'images/sections/friendly-nurse.jpg',
    source: require('../../assets/images/sections/friendly-nurse.jpg'),
  },
  hospitalCorridor: {
    kind: 'image',
    file: 'images/sections/hospital-corridor.jpg',
    source: require('../../assets/images/sections/hospital-corridor.jpg'),
  },
  stethoscopeDetail: {
    kind: 'image',
    file: 'images/sections/stethoscope-detail.jpg',
    source: require('../../assets/images/sections/stethoscope-detail.jpg'),
  },
  seniorCare: {
    kind: 'image',
    file: 'images/sections/senior-care.jpg',
    source: require('../../assets/images/sections/senior-care.jpg'),
  },
  doctorCheckup: {
    kind: 'image',
    file: 'images/sections/doctor-checkup.jpg',
    source: require('../../assets/images/sections/doctor-checkup.jpg'),
  },
  waitingArea: {
    kind: 'image',
    file: 'images/sections/waiting-area.jpg',
    source: require('../../assets/images/sections/waiting-area.jpg'),
  },
};

export type VideoName = 'clinicCorridor';

export const videos: Readonly<Record<VideoName, MediaVideo>> = {
  clinicCorridor: {
    kind: 'video',
    file: 'video/clinic-corridor.mp4',
    source: require('../../assets/video/clinic-corridor.mp4'),
    poster: {
      kind: 'image',
      file: 'video/clinic-corridor-poster.jpg',
      source: require('../../assets/video/clinic-corridor-poster.jpg'),
    },
  },
};

/** Every bundled file path (relative to `mobile/assets`), placeholders excluded. */
export function bundledMediaFiles(): string[] {
  const files: string[] = [];
  const addImage = (img: MediaImage) => {
    if (img.kind === 'image') files.push(img.file);
  };
  heroImages.forEach(addImage);
  Object.values(sectionImages).forEach(addImage);
  Object.values(videos).forEach((v) => {
    if (v.kind === 'video') files.push(v.file);
    addImage(v.poster);
  });
  return files;
}
