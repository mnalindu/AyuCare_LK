import { Directory, File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

type Fact = { label: string; value: string };

/** One page for every printed paper: prescription, lab report, bill. All values are ready-made text. */
export type PrintableDocument = {
  title: string;
  /** File name without `.pdf`: the document number, never a name of a person. */
  fileName: string;
  hospital: { name: string; address: string | null; phone: string | null };
  facts: Fact[];
  table?: { columns: { label: string; align?: 'left' | 'right' }[]; rows: string[][] };
  totals?: Fact[];
  notes?: string[];
  footer: string;
};

/** A4 in points (72 per inch). */
const A4 = { width: 595, height: 842 } as const;
/** Android tells us that sharing is done before the other app has read the file. */
export const SHARED_FILE_KEEP_MS = 60_000;

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (text: string): string => text.replace(/[&<>"']/g, (c) => ESCAPES[c] ?? c);

/** Paper is always black on white, so these colours do not follow the app theme. */
const STYLE = `
@page { size: A4; margin: 16mm; }
* { box-sizing: border-box; }
body { margin: 0; font-family: sans-serif; font-size: 11pt; color: #000; background: #fff; }
header { border-bottom: 1pt solid #000; padding-bottom: 8pt; margin-bottom: 12pt; }
h1 { font-size: 14pt; margin: 0; } h2 { font-size: 16pt; margin: 0 0 8pt; } p { margin: 2pt 0; }
table { width: 100%; border-collapse: collapse; margin: 12pt 0; }
th, td { text-align: left; vertical-align: top; padding: 4pt 6pt; border-bottom: 0.5pt solid #999; overflow-wrap: anywhere; }
tr { page-break-inside: avoid; } .right { text-align: right; } .totals { text-align: right; }
footer { margin-top: 16pt; padding-top: 6pt; border-top: 0.5pt solid #999; font-size: 9pt; }
`;

export function buildDocumentHtml(doc: PrintableDocument): string {
  const { hospital, table } = doc;
  const factLines = (facts: Fact[]) => facts.map((f) => `<p>${esc(f.label)}: <strong>${esc(f.value)}</strong></p>`).join('');
  const cell = (tag: 'th' | 'td', text: string, column: number) =>
    `<${tag}${table?.columns[column]?.align === 'right' ? ' class="right"' : ''}>${esc(text)}</${tag}>`;
  return [
    `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(doc.title)}</title><style>${STYLE}</style></head><body>`,
    `<header><h1>${esc(hospital.name)}</h1>`,
    ...[hospital.address, hospital.phone].map((line) => (line ? `<p>${esc(line)}</p>` : '')),
    `</header><h2>${esc(doc.title)}</h2>${factLines(doc.facts)}`,
    table
      ? `<table><thead><tr>${table.columns.map((c, i) => cell('th', c.label, i)).join('')}</tr></thead><tbody>${table.rows
          .map((row) => `<tr>${row.map((text, i) => cell('td', text, i)).join('')}</tr>`)
          .join('')}</tbody></table>`
      : '',
    doc.totals?.length ? `<div class="totals">${factLines(doc.totals)}</div>` : '',
    ...(doc.notes ?? []).map((note) => `<p>${esc(note)}</p>`),
    `<footer>${esc(doc.footer)}</footer></body></html>`,
  ].join('');
}

/** Opens the print screen of the phone. */
export async function printDocument(doc: PrintableDocument): Promise<void> {
  try {
    await Print.printAsync({ html: buildDocumentHtml(doc), ...A4 });
  } catch (error) {
    // iPhone reports a closed print screen as an error.
    if (!(error instanceof Error && /did not complete/i.test(error.message))) throw error;
  }
}

const documentsFolder = () => new Directory(Paths.cache, 'documents');

function remove(entry: File | Directory): void {
  try {
    if (entry.exists) entry.delete();
  } catch {
    // Already gone or still open; the next start tries again.
  }
}

/** Deletes every PDF this app has made. Called when the signed-in part of the app opens and closes. */
export function cleanOldDocuments(): void {
  if (Platform.OS === 'web') return;
  remove(documentsFolder());
  // Where expo-print writes its files.
  remove(new Directory(Paths.cache, 'Print'));
}

/** PDFs that wait to be deleted. Sharing the same document again starts its time anew. */
const waiting = new Map<string, ReturnType<typeof setTimeout>>();

function removeLater(file: File, ms: number): void {
  const { uri } = file;
  clearTimeout(waiting.get(uri));
  waiting.set(
    uri,
    setTimeout(() => {
      waiting.delete(uri);
      remove(file);
    }, ms),
  );
}

/** Makes a PDF, opens the share screen and deletes the PDF. `false` when this phone cannot share. */
export async function shareDocument(doc: PrintableDocument): Promise<boolean> {
  if (!(await Sharing.isAvailableAsync())) return false;
  const { uri } = await Print.printToFileAsync({ html: buildDocumentHtml(doc), ...A4 });
  const file = new File(uri);
  let wait = 0;
  try {
    const folder = documentsFolder();
    folder.create({ intermediates: true, idempotent: true });
    const name = doc.fileName.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'document';
    await file.move(new File(folder, `${name}.pdf`), { overwrite: true });
    clearTimeout(waiting.get(file.uri));
    await Sharing.shareAsync(file.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: doc.title });
    if (Platform.OS === 'android') wait = SHARED_FILE_KEEP_MS;
    return true;
  } finally {
    if (wait > 0) removeLater(file, wait);
    else remove(file);
  }
}
