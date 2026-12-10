import { Tabs } from 'expo-router/js-tabs';

import { tabIcon, tabScreenOptions } from '@/features/shared/navigation';
import { t } from '@/i18n';

export default function PatientTabs() {
  return (
    <Tabs screenOptions={tabScreenOptions}>
      <Tabs.Screen name="home" options={{ title: t('tab.home'), tabBarIcon: tabIcon('home', 'home-outline') }} />
      <Tabs.Screen
        name="appointments"
        options={{ title: t('tab.appointments'), tabBarIcon: tabIcon('calendar', 'calendar-outline') }}
      />
      <Tabs.Screen name="queue" options={{ title: t('tab.queue'), tabBarIcon: tabIcon('people', 'people-outline') }} />
      <Tabs.Screen name="profile" options={{ title: t('tab.profile'), tabBarIcon: tabIcon('person-circle', 'person-circle-outline') }} />
    </Tabs>
  );
}
