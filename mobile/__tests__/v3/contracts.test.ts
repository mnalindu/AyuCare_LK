import * as fs from 'fs';
import * as path from 'path';

import { z } from 'zod';

import * as types from '@/types';

import { contracts } from '../fixtures';

const SCHEMA_DIR = path.join(__dirname, '..', '..', '..', 'docs', 'mobile', 'v3', 'schemas');
const TYPES_DIR = path.join(__dirname, '..', '..', 'src', 'types');
const names = Object.keys(contracts);
const contract = (name: string) => {
  const c = contracts[name];
  if (!c) throw new Error(`No contract ${name}`);
  return c;
};
const jsonFor = (name: string): string => `${JSON.stringify(z.toJSONSchema(contract(name).schema), null, 2)}\n`;
const fileOf = (name: string): string => path.join(SCHEMA_DIR, `${name}.json`);

/** Parts of other types, inputs and app-only data: they are not an answer of their own. */
const NOT_AN_ANSWER = new Set([
  'SessionUserSchema',
  'StatusEventSchema',
  'HospitalChainSchema',
  'BranchContactSchema',
  'BranchSchema',
  'DirectorySchema',
  'BranchFeaturesSchema',
  'DoctorRefSchema',
  'VitalSignSchema',
  'PrescriptionItemSchema',
  'LabResultSchema',
  'PharmacyOrderItemSchema',
  'BillLineSchema',
  'PaymentSchema',
  'ReadingInputSchema',
]);

describe('contract types (API_CONTRACT.md sections 3 to 8)', () => {
  it('every answer type has a schema and a synthetic fixture that parses', () => {
    for (const name of names) {
      const { schema, fixture } = contract(name);
      const parsed = schema.safeParse(fixture);
      expect({ name, ok: parsed.success, error: parsed.error?.message }).toEqual({ name, ok: true, error: undefined });
      // Nothing in the example is unknown to the type.
      expect({ name, data: parsed.data }).toEqual({ name, data: fixture });
    }
  });

  it('every object type exported from src/types is in the list or known not to be an answer', () => {
    const missing = Object.entries(types)
      .filter(([, value]) => value instanceof z.ZodObject)
      .map(([key]) => key)
      .filter((key) => !NOT_AN_ANSWER.has(key) && !names.includes(key.replace(/Schema$/, '')));
    expect(missing).toEqual([]);
  });

  it('src/types/index.ts exports every type file', () => {
    const index = fs.readFileSync(path.join(TYPES_DIR, 'index.ts'), 'utf8');
    const files = fs
      .readdirSync(TYPES_DIR)
      .map((f) => f.replace(/\.ts$/, ''))
      .filter((f) => f !== 'index');
    expect(files.filter((file) => !index.includes(`'./${file}'`))).toEqual([]);
  });

  it('the exported JSON Schema files are the same as the zod types', () => {
    // After a wanted change of a type: delete its file and run this test twice. The first run writes the file and fails.
    fs.mkdirSync(SCHEMA_DIR, { recursive: true });
    const written = names.filter((name) => !fs.existsSync(fileOf(name)));
    for (const name of written) fs.writeFileSync(fileOf(name), jsonFor(name));
    expect({ writtenNow: written }).toEqual({ writtenNow: [] });
    expect(fs.readdirSync(SCHEMA_DIR).sort()).toEqual(names.map((n) => `${n}.json`).sort());
    for (const name of names) {
      const json = fs.readFileSync(fileOf(name), 'utf8').replace(/\r\n/g, '\n');
      expect({ name, json }).toEqual({ name, json: jsonFor(name) });
    }
  });

  it('a field outside the contract, such as the private note of the doctor, is refused by the JSON Schema', () => {
    const visit = z.toJSONSchema(types.VisitDetailSchema);
    expect(visit.additionalProperties).toBe(false);
    expect(Object.keys(visit.properties ?? {}).filter((key) => key === 'notes' || key === 'observations')).toEqual([]);
  });

  it('money is whole cents and optional data is null, not left out', () => {
    const bill = contract('Bill');
    expect(bill.schema.safeParse({ ...(bill.fixture as object), totalCents: 1400.5 }).success).toBe(false);
    const order = contract('PharmacyOrder');
    expect(order.schema.safeParse({ ...(order.fixture as object), totalCents: undefined }).success).toBe(false);
  });

  it('a notification for a page this version does not know is still readable', () => {
    const n = contract('PatientNotification');
    expect(n.schema.safeParse({ ...(n.fixture as object), target: { screen: 'something-new', id: 'x' } }).success).toBe(true);
    expect(types.NOTIFICATION_SCREENS).toEqual([
      'appointment',
      'queue',
      'prescription',
      'pharmacyOrder',
      'lab',
      'bill',
      'family',
      'requests',
    ]);
  });
});

describe('reading entry limits (entry mistakes only)', () => {
  it.each([
    ['BLOOD_PRESSURE', 'mmHg', 120, 80, true],
    ['BLOOD_PRESSURE', 'mmHg', 300, 200, true],
    ['BLOOD_PRESSURE', 'mmHg', 301, 80, false],
    ['BLOOD_PRESSURE', 'mmHg', 120, 19, false],
    ['BLOOD_PRESSURE', 'mmHg', 80, 80, false],
    ['BLOOD_PRESSURE', 'mmHg', 120, null, false],
    ['BLOOD_SUGAR', 'mg/dL', 10, null, true],
    ['BLOOD_SUGAR', 'mg/dL', 5, null, false],
    ['BLOOD_SUGAR', 'mmol/L', 5, null, true],
    ['BLOOD_SUGAR', 'mmol/L', 56, null, false],
    ['BLOOD_SUGAR', 'mg/dL', 100, 80, false],
    ['WEIGHT', 'kg', 0.5, null, true],
    ['WEIGHT', 'kg', 401, null, false],
    ['WEIGHT', 'lb', 100, null, false],
    ['TEMPERATURE', '°C', 45, null, true],
    ['TEMPERATURE', '°C', 24.9, null, false],
    ['PULSE', 'bpm', 20, null, true],
    ['PULSE', 'bpm', 301, null, false],
  ] as const)('%s %s %s/%s -> %s', (type, unit, value, value2, expected) => {
    const input = { type, unit, value, value2, takenAt: '2026-12-10T07:00:00+05:30', note: null };
    expect(types.ReadingInputSchema.safeParse(input).success).toBe(expected);
  });
});

describe('timestamps of the older types', () => {
  it.each(['Appointment', 'PatientQueue'])('%s refuses a text that is not a timestamp', (type) => {
    const entry = contracts[type];
    if (!entry) throw new Error('no contract');
    const value = entry.fixture as Record<string, unknown>;
    const key = type === 'Appointment' ? 'createdAt' : 'updatedAt';
    expect(entry.schema.safeParse(value).success).toBe(true);
    expect(entry.schema.safeParse({ ...value, [key]: 'yesterday' }).success).toBe(false);
  });
});
