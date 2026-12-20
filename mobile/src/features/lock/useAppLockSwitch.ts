import { useState } from 'react';

import { useToast } from '@/components';
import { t } from '@/i18n';

import { confirmPhoneOwner, phoneHasScreenLock } from './deviceAuth';
import { saveAppLock } from './store';

/** Turns app lock on or off. Both need the phone's owner, so someone else cannot switch it off. */
export function useAppLockSwitch() {
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const change = async (on: boolean): Promise<void> => {
    setBusy(true);
    try {
      if (on && !(await phoneHasScreenLock())) {
        toast.show(t('lock.needsScreenLock'), 'error');
        return;
      }
      if ((await confirmPhoneOwner()) !== 'ok') {
        toast.show(t('lock.notChanged'), 'error');
        return;
      }
      await saveAppLock(on);
      toast.show(t(on ? 'lock.turnedOn' : 'lock.turnedOff'), 'success');
    } catch {
      toast.show(t('lock.notChanged'), 'error');
    } finally {
      setBusy(false);
    }
  };

  return { busy, change };
}
