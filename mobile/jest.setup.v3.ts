/* eslint-disable @typescript-eslint/no-require-imports */
type MockInput = string | Uint8Array;

/**
 * expo-crypto AES-GCM with real encryption from Node, so tests prove that stored text is unreadable
 * and that a changed file, another key or other associated data is refused. Same shape as the SDK 58 API:
 * strings are base64, a new 12 byte nonce for every write, 16 byte tag.
 */
jest.mock('expo-crypto', () => {
  const nodeCrypto = require('node:crypto') as typeof import('node:crypto');
  const IV = 12;
  const TAG = 16;
  const bytes = (input: MockInput) => (typeof input === 'string' ? Buffer.from(input, 'base64') : Buffer.from(input));

  class MockAesKey {
    raw: Buffer;
    constructor(raw: Buffer) {
      this.raw = raw;
    }
    static async generate(size = 256) {
      return new MockAesKey(nodeCrypto.randomBytes(size / 8));
    }
    static async import(input: MockInput, encoding?: 'hex' | 'base64') {
      const raw = typeof input === 'string' ? Buffer.from(input, encoding) : Buffer.from(input);
      if (![16, 24, 32].includes(raw.length)) throw new Error('Invalid key size');
      return new MockAesKey(raw);
    }
    get size() {
      return this.raw.length * 8;
    }
    async encoded(encoding: 'hex' | 'base64') {
      return this.raw.toString(encoding);
    }
  }

  class MockSealed {
    raw: Buffer;
    constructor(raw: Buffer) {
      this.raw = raw;
    }
    static fromCombined(combined: MockInput) {
      const raw = bytes(combined);
      if (raw.length < IV + TAG) throw new Error('Sealed data is too short');
      return new MockSealed(raw);
    }
    async combined(encoding?: 'bytes' | 'base64') {
      return encoding === 'base64' ? this.raw.toString('base64') : new Uint8Array(this.raw);
    }
  }

  return {
    AESKeySize: { AES128: 128, AES192: 192, AES256: 256 },
    AESEncryptionKey: MockAesKey,
    AESSealedData: MockSealed,
    aesEncryptAsync: jest.fn(async (plain: MockInput, key: MockAesKey, options: { additionalData?: MockInput } = {}) => {
      const iv = nodeCrypto.randomBytes(IV);
      const cipher = nodeCrypto.createCipheriv('aes-256-gcm', key.raw, iv);
      if (options.additionalData) cipher.setAAD(bytes(options.additionalData));
      const body = Buffer.concat([cipher.update(bytes(plain)), cipher.final()]);
      return new MockSealed(Buffer.concat([iv, body, cipher.getAuthTag()]));
    }),
    aesDecryptAsync: jest.fn(async (sealed: MockSealed, key: MockAesKey, options: { additionalData?: MockInput } = {}) => {
      const { raw } = sealed;
      const decipher = nodeCrypto.createDecipheriv('aes-256-gcm', key.raw, raw.subarray(0, IV));
      if (options.additionalData) decipher.setAAD(bytes(options.additionalData));
      decipher.setAuthTag(raw.subarray(raw.length - TAG));
      return new Uint8Array(Buffer.concat([decipher.update(raw.subarray(IV, raw.length - TAG)), decipher.final()]));
    }),
  };
});

jest.mock('expo-local-authentication', () => ({
  SecurityLevel: { NONE: 0, SECRET: 1, BIOMETRIC_WEAK: 2, BIOMETRIC_STRONG: 3 },
  getEnrolledLevelAsync: jest.fn(async () => 3),
  authenticateAsync: jest.fn(async () => ({ success: true })),
}));

jest.mock('expo-screen-capture', () => ({
  preventScreenCaptureAsync: jest.fn(async () => undefined),
  allowScreenCaptureAsync: jest.fn(async () => undefined),
  enableAppSwitcherProtectionAsync: jest.fn(async () => undefined),
  disableAppSwitcherProtectionAsync: jest.fn(async () => undefined),
}));

jest.mock('expo-print', () => ({
  printAsync: jest.fn(async () => undefined),
  printToFileAsync: jest.fn(async () => ({ uri: 'file:///cache/Print/random.pdf', numberOfPages: 1 })),
}));

jest.mock('expo-sharing', () => ({
  isAvailableAsync: jest.fn(async () => true),
  shareAsync: jest.fn(async () => undefined),
}));

type MockPathPart = string | { uri: string };

/** Only what `printDocument.ts` uses of the SDK 58 File and Directory classes; nothing is written to disk. */
jest.mock('expo-file-system', () => {
  class MockEntry {
    uri: string;
    exists = true;
    constructor(...parts: MockPathPart[]) {
      this.uri = parts.map((p) => (typeof p === 'string' ? p : p.uri).replace(/\/+$/, '')).join('/');
    }
  }
  class MockFile extends MockEntry {}
  class MockDirectory extends MockEntry {}
  Object.assign(MockFile.prototype, {
    delete: jest.fn(),
    move: jest.fn(async function move(this: MockEntry, to: MockEntry) {
      this.uri = to.uri;
    }),
  });
  Object.assign(MockDirectory.prototype, { delete: jest.fn(), create: jest.fn() });
  return { File: MockFile, Directory: MockDirectory, Paths: { cache: new MockDirectory('file:///cache') } };
});

type MockScheduled = { identifier: string; content: { title?: string; body?: string; data?: Record<string, unknown> }; trigger: { type: string; date: Date | number; channelId?: string } };

/**
 * expo-notifications, local notifications only (SDK 58 names). The scheduled list lives in the mock;
 * tests read it with `__scheduled()` and set the permission with `__setPermission()`.
 */
jest.mock('expo-notifications', () => {
  let scheduled: MockScheduled[] = [];
  let status: 'granted' | 'denied' | 'undetermined' = 'granted';
  let seq = 0;
  const permission = () => ({ status, granted: status === 'granted', canAskAgain: status === 'undetermined', expires: 'never' });
  return {
    SchedulableTriggerInputTypes: { DATE: 'date', TIME_INTERVAL: 'timeInterval' },
    AndroidImportance: { DEFAULT: 5, HIGH: 6, MAX: 7 },
    setNotificationHandler: jest.fn(),
    setNotificationChannelAsync: jest.fn(async () => null),
    getPermissionsAsync: jest.fn(async () => permission()),
    requestPermissionsAsync: jest.fn(async () => {
      if (status === 'undetermined') status = 'granted';
      return permission();
    }),
    scheduleNotificationAsync: jest.fn(async (request: Omit<MockScheduled, 'identifier'>) => {
      seq += 1;
      const identifier = `notification-${seq}`;
      scheduled.push({ identifier, content: request.content, trigger: request.trigger });
      return identifier;
    }),
    cancelScheduledNotificationAsync: jest.fn(async (id: string) => {
      scheduled = scheduled.filter((n) => n.identifier !== id);
    }),
    getAllScheduledNotificationsAsync: jest.fn(async () => [...scheduled]),
    __scheduled: () => [...scheduled],
    __setPermission: (next: 'granted' | 'denied' | 'undetermined') => {
      status = next;
    },
    __reset: () => {
      scheduled = [];
      status = 'granted';
    },
  };
});

/** expo-calendar (legacy API): the system "new event" screen and the calendar permission. */
jest.mock('expo-calendar/legacy', () => ({
  createEventInCalendarAsync: jest.fn(async () => ({ action: 'saved', id: 'event-1' })),
  getCalendarPermissionsAsync: jest.fn(async () => ({ status: 'undetermined', granted: false, canAskAgain: true, expires: 'never' })),
  requestCalendarPermissionsAsync: jest.fn(async () => ({ status: 'granted', granted: true, canAskAgain: true, expires: 'never' })),
}));
