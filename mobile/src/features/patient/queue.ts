import * as Haptics from 'expo-haptics';
import { useEffect, useRef } from 'react';

import { t } from '@/i18n';
import { roundWaitMinutes } from '@/lib/format';
import type { PatientQueue } from '@/types';

export function aheadLabel(count: number): string {
  if (count <= 0) return t('queue.ahead.zero');
  if (count === 1) return t('queue.ahead.one');
  return t('queue.ahead.other', { count });
}

/** "About 20 min", rounded to 5 and labeled as an estimate by the caller. Null when unknown. */
export function waitLabel(minutes: number | null): string | null {
  if (minutes === null || minutes <= 0) return null;
  return t('queue.wait', { minutes: roundWaitMinutes(minutes) });
}

/** Fires one success haptic when this appointment's queue status becomes CALLED (not on every poll). */
export function useCalledHaptic(queue: PatientQueue | null | undefined): void {
  const notifiedFor = useRef<string | null>(null);
  const status = queue?.status;
  const appointmentId = queue?.appointmentId ?? null;
  useEffect(() => {
    if (status === 'CALLED' && appointmentId && notifiedFor.current !== appointmentId) {
      notifiedFor.current = appointmentId;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    }
  }, [status, appointmentId]);
}
