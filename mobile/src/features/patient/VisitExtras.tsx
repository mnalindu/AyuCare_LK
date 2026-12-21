import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, Button, useToast } from '@/components';
import { t } from '@/i18n';
import { useToday } from '@/lib/useToday';
import { askNotificationPermission, notificationPermission, type NotificationPermission } from '@/lib/localNotifications';
import { useBranchId } from '@/session/branch';
import { useSession } from '@/session/session';
import { spacing } from '@/theme';
import type { Appointment } from '@/types';

import { addVisitToCalendar } from './visitCalendar';
import { syncVisitReminders } from './visitReminders';

/** "Add to calendar" and "Remind me" for a visit that is still to come. Both are optional. */
export function VisitExtras({ appointment: a }: { appointment: Appointment }) {
  const toast = useToast();
  const branchId = useBranchId();
  const profileId = useSession().user?.id ?? null;
  const today = useToday();
  const [permission, setPermission] = useState<NotificationPermission | null>(null);
  const [opening, setOpening] = useState(false);
  const [asking, setAsking] = useState(false);
  const [waiting, setWaiting] = useState<number | null>(null);

  // Only reads the setting; the question itself waits for the button.
  useEffect(() => {
    let live = true;
    (async () => {
      const p = await notificationPermission();
      if (!live) return;
      setPermission(p);
      // Says only what is really set on this phone.
      if (p === 'granted' && profileId) {
        const n = await syncVisitReminders(branchId, profileId, a).catch(() => 0);
        if (live) setWaiting(n);
      }
    })();
    return () => {
      live = false;
    };
  }, [branchId, profileId, a]);

  const upcoming = (a.status === 'REQUESTED' || a.status === 'CONFIRMED') && a.date >= today;
  if (!upcoming) return null;

  const onCalendar = async () => {
    setOpening(true);
    try {
      await addVisitToCalendar(a);
    } catch {
      toast.show(t('calendar.failed'), 'error');
    } finally {
      setOpening(false);
    }
  };

  const onRemind = async () => {
    setAsking(true);
    const p = await askNotificationPermission();
    setPermission(p);
    setAsking(false);
    if (p === 'granted' && profileId) setWaiting(await syncVisitReminders(branchId, profileId, a).catch(() => 0));
  };

  return (
    <View style={styles.box}>
      <Button
        label={t('calendar.add')}
        variant="outline"
        icon="calendar-outline"
        onPress={onCalendar}
        loading={opening}
        disabled={opening}
      />
      {permission === 'undetermined' ? (
        <Button
          label={t('reminder.visit.remindMe')}
          variant="outline"
          icon="notifications-outline"
          onPress={onRemind}
          loading={asking}
          disabled={asking}
        />
      ) : permission === 'granted' && (a.status === 'REQUESTED' || waiting) ? (
        <AppText variant="caption" color="textMuted" accessibilityLiveRegion="polite">
          {a.status === 'REQUESTED' ? t('reminder.visit.afterConfirm') : waiting === 2 ? t('reminder.visit.on') : t('reminder.visit.onOne')}
        </AppText>
      ) : permission === 'denied' ? (
        <AppText variant="caption" color="textMuted" accessibilityLiveRegion="polite">
          {t('reminder.visit.off')}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({ box: { gap: spacing.sm } });
