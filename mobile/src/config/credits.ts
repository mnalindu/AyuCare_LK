/**
 * Media credits (V3). Keep in sync with `assets/CREDITS.md`.
 * `file` is relative to `mobile/assets` and must be referenced by `src/config/media.ts`.
 */

export type MediaLicense = 'Unsplash License' | 'Pexels License';

export type Credit = {
  file: string;
  /** Short description of the subject, shown on the credits screen. */
  subject: string;
  sourceUrl: string;
  author: string;
  license: MediaLicense;
  /** YYYY-MM-DD */
  downloaded: string;
};

const DOWNLOADED = '2026-12-11';

export const LICENSE_URLS: Readonly<Record<MediaLicense, string>> = {
  'Unsplash License': 'https://unsplash.com/license',
  'Pexels License': 'https://www.pexels.com/license/',
};

export const credits: readonly Credit[] = [
  {
    file: 'images/hero/hero-01.jpg',
    subject: 'Doctor talking with a patient',
    sourceUrl: 'https://unsplash.com/photos/doctor-consults-with-patient-in-medical-office-iyeUwItlIPk',
    author: 'Vitaly Gariev',
    license: 'Unsplash License',
    downloaded: DOWNLOADED,
  },
  {
    file: 'images/hero/hero-02.jpg',
    subject: 'Doctor consultation',
    sourceUrl: 'https://www.pexels.com/photo/a-doctor-talking-the-patient-7579831/',
    author: 'cottonbro studio',
    license: 'Pexels License',
    downloaded: DOWNLOADED,
  },
  {
    file: 'images/hero/hero-03.jpg',
    subject: 'Clinic reception desk',
    sourceUrl: 'https://www.pexels.com/photo/couple-looking-at-documents-in-reception-of-medical-center-7108325/',
    author: 'Pavel Danilyuk',
    license: 'Pexels License',
    downloaded: DOWNLOADED,
  },
  {
    file: 'images/hero/hero-04.jpg',
    subject: 'Woman using a smartphone',
    sourceUrl: 'https://www.pexels.com/photo/content-calm-lady-in-indian-dress-surfing-smartphone-4307697/',
    author: 'Ketut Subiyanto',
    license: 'Pexels License',
    downloaded: DOWNLOADED,
  },
  {
    file: 'images/hero/hero-05.jpg',
    subject: 'Doctor with a family',
    sourceUrl: 'https://www.pexels.com/photo/doctor-consults-family-in-medical-office-39192347/',
    author: 'Vitaly Gariev',
    license: 'Pexels License',
    downloaded: DOWNLOADED,
  },
  {
    file: 'images/hero/hero-06.jpg',
    subject: 'Doctor greeting a patient',
    sourceUrl: 'https://www.pexels.com/photo/smiling-doctor-and-patient-shaking-hands-8313187/',
    author: 'RDNE Stock project',
    license: 'Pexels License',
    downloaded: DOWNLOADED,
  },
  {
    file: 'images/sections/friendly-nurse.jpg',
    subject: 'Friendly nurse',
    sourceUrl: 'https://www.pexels.com/photo/portrait-of-a-nurse-smiling-6129501/',
    author: 'RDNE Stock project',
    license: 'Pexels License',
    downloaded: DOWNLOADED,
  },
  {
    file: 'images/sections/hospital-corridor.jpg',
    subject: 'Hospital corridor',
    sourceUrl: 'https://unsplash.com/photos/well-lit-hospital-hallway-with-doors-at-the-end-of-the-corridor-jhSkpyCwJI0',
    author: 'Fabio Sasso',
    license: 'Unsplash License',
    downloaded: DOWNLOADED,
  },
  {
    file: 'images/sections/stethoscope-detail.jpg',
    subject: 'Stethoscope detail',
    sourceUrl: 'https://unsplash.com/photos/a-close-up-of-a-speaker-z5iSCz0qKXY',
    author: 'Etactics Inc',
    license: 'Unsplash License',
    downloaded: DOWNLOADED,
  },
  {
    file: 'images/sections/senior-care.jpg',
    subject: 'Senior patient care',
    sourceUrl: 'https://www.pexels.com/photo/caregiver-talking-with-patient-on-bed-18459702/',
    author: 'Jsme MILA',
    license: 'Pexels License',
    downloaded: DOWNLOADED,
  },
  {
    file: 'images/sections/doctor-checkup.jpg',
    subject: 'Doctor check-up with a stethoscope',
    sourceUrl: 'https://unsplash.com/photos/doctor-using-stethoscope-to-examine-patients-chest-lDH1fxwguxw',
    author: 'Vitaly Gariev',
    license: 'Unsplash License',
    downloaded: DOWNLOADED,
  },
  {
    file: 'images/sections/waiting-area.jpg',
    subject: 'Calm waiting area',
    sourceUrl: 'https://www.pexels.com/photo/waiting-room-in-a-hospital-8459996/',
    author: 'Los Muertos Crew',
    license: 'Pexels License',
    downloaded: DOWNLOADED,
  },
  {
    file: 'video/clinic-corridor.mp4',
    subject: 'Clinic corridor (video)',
    sourceUrl: 'https://www.pexels.com/video/healthcare-workers-talking-on-hospital-corridor-6130553/',
    author: 'RDNE Stock project',
    license: 'Pexels License',
    downloaded: DOWNLOADED,
  },
  {
    file: 'video/clinic-corridor-poster.jpg',
    subject: 'Clinic corridor (video poster frame)',
    sourceUrl: 'https://www.pexels.com/video/healthcare-workers-talking-on-hospital-corridor-6130553/',
    author: 'RDNE Stock project',
    license: 'Pexels License',
    downloaded: DOWNLOADED,
  },
];
