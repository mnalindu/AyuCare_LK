import * as Calendar from 'expo-calendar/legacy';
import { Platform } from 'react-native';

import { t } from '@/i18n';
import { COLOMBO_TIME_ZONE } from '@/lib/datetime';
import type { Appointment } from '@/types';

import { visitStart } from './visitReminders';

/**
 * Opens the phone's own "new event" screen; the patient saves it there. Only a plain title and the time:
 * no doctor, reason or other health detail. iPhones before iOS 17 need calendar permission for this screen,
 * so only there it is asked, and only now that the patient tapped.
 */
export async function addVisitToCalendar(a: Pick<Appointment, 'date' | 'time'>): Promise<void> {
  if (Platform.OS === 'ios' && Number.parseInt(String(Platform.Version), 10) < 17) {
    const permission = await Calendar.requestCalendarPermissionsAsync();
    if (!permission.granted) throw new Error('Calendar permission not given');
  }
  const start = visitStart(a);
  await Calendar.createEventInCalendarAsync({
    title: t('calendar.visitTitle'),
    startDate: start,
    endDate: start,
    timeZone: COLOMBO_TIME_ZONE,
  });
}
