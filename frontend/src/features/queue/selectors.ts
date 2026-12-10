import type { EstimatedWaitingTime, QueueEntry, QueueSummary } from './types';
export const consultationMinutes: Record<string, number> = { 'DEMO-DR-01': 15, 'DEMO-DR-02': 20, 'DEMO-DR-03': 15 };
export function queueSummary(entries: QueueEntry[]): QueueSummary {
  const count = (status: string) => entries.filter(q => q.queueStatus === status).length;
  const completed = count('COMPLETED'); const cancelled = count('CANCELLED');
  return { total: entries.length, waiting: count('WAITING'), active: count('CALLED') + count('IN_CONSULTATION'), completed, skipped: count('SKIPPED'), cancelled, progress: entries.length > cancelled ? Math.round(completed / (entries.length - cancelled) * 100) : 0 };
}
/** Illustrative FIFO duration estimate. No intelligent prediction backend. */
export function estimateWait(entry: QueueEntry, entries: QueueEntry[], now = new Date()): EstimatedWaitingTime {
  const sameQueue = entries.filter(q => q.doctorId === entry.doctorId && q.queueDate === entry.queueDate);
  const waiting = sameQueue.filter(q => q.queueStatus === 'WAITING').sort((a, b) => a.queueOrderAt.localeCompare(b.queueOrderAt) || a.queueNumber.localeCompare(b.queueNumber, undefined, { numeric: true }));
  const position = entry.queueStatus === 'WAITING' ? waiting.findIndex(q => q.queueEntryId === entry.queueEntryId) + 1 : 0;
  const duration = consultationMinutes[entry.doctorId] ?? 15;
  const active = sameQueue.find(q => ['CALLED', 'IN_CONSULTATION'].includes(q.queueStatus));
  const elapsed = active?.consultationStartedAt ? Math.max(0, Math.floor((now.getTime() - Date.parse(active.consultationStartedAt)) / 60000)) : 0;
  const remaining = active ? Math.max(1, duration - elapsed) : 0;
  return { queueEntryId: entry.queueEntryId, position, estimatedMinutes: position > 0 ? (position - 1) * duration + remaining : 0, isEstimate: true };
}
