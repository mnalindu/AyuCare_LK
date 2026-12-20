import { useEffect, useState } from 'react';

import { ConfirmSheet } from '@/components';
import { t } from '@/i18n';
import { useSession } from '@/session/session';

import { phoneHasScreenLock } from './deviceAuth';
import { saveLockOffered, useLockSettings } from './store';
import { useAppLockSwitch } from './useAppLockSwitch';

/** Offers app lock once, after the first sign-in on a phone that has a screen lock. */
export function AppLockOffer({ paused = false }: { paused?: boolean }) {
  const { status } = useSession();
  const { appLock, offered, ready } = useLockSettings();
  const { busy, change } = useAppLockSwitch();
  const [possible, setPossible] = useState(false);
  const due = ready && !appLock && !offered && status === 'signedIn' && !paused;

  useEffect(() => {
    if (!due) return;
    let active = true;
    phoneHasScreenLock()
      .then((has) => {
        if (active) setPossible(has);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [due]);

  const accept = async () => {
    await change(true);
    await saveLockOffered();
  };

  return (
    <ConfirmSheet
      visible={(due || busy) && possible}
      title={t('lock.offerTitle')}
      body={t('lock.offerBody')}
      confirmLabel={t('lock.offerAccept')}
      cancelLabel={t('lock.offerLater')}
      loading={busy}
      onConfirm={accept}
      onCancel={saveLockOffered}
    />
  );
}
