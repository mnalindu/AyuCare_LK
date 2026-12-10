'use client';
import React, { useCallback, useRef, useState } from 'react';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { updateQueueStatus } from '../services/mock-service';
import type { QueueEntry, QueueStatus } from '../types';
import { actionLabels } from './queue-status-actions';
export function QueueStatusDialog({ entry, status, onClose }: { entry: QueueEntry; status: QueueStatus; onClose: () => void }) {
  const [busy, setBusy] = useState(false); const [error, setError] = useState<string | null>(null); const lock = useRef(false); const toast = useToast();
  const close = useCallback(() => { if (!lock.current) onClose(); }, [onClose]);
  async function confirm() { if (lock.current) return; lock.current = true; setBusy(true); setError(null); try { await updateQueueStatus(entry.queueEntryId, status); toast.success('Queue updated', `${entry.queueNumber}: ${status.replaceAll('_', ' ').toLowerCase()}`); onClose(); } catch (err) { setError(err instanceof Error ? err.message : 'Unable to update queue.'); } finally { lock.current = false; setBusy(false); } }
  return <Dialog isOpen onClose={close} title={actionLabels[status]} description={`Confirm this action for queue number ${entry.queueNumber}.`}><p className="text-sm text-text-muted">{status === 'COMPLETED' ? 'This marks the demo consultation and its linked appointment as completed.' : status === 'WAITING' ? 'This returns the skipped patient to the end of the assigned doctor queue.' : status === 'CANCELLED' ? 'The queue record is retained. The confirmed appointment can be checked in again.' : 'The queue overview and waiting room display will update.'}</p>{error && <p role="alert" className="text-sm text-danger">{error}</p>}<div className="flex justify-end gap-3"><Button variant="secondary" onClick={close} disabled={busy}>Go back</Button><Button variant={status === 'CANCELLED' ? 'destructive' : 'primary'} isLoading={busy} onClick={confirm}>Confirm {actionLabels[status].toLowerCase()}</Button></div></Dialog>;
}
