import { Tabs } from 'expo-router/js-tabs';

import { renderTabBar, tabIcon, useTabScreenOptions } from '@/features/shared/navigation';
import { t } from '@/i18n';

export default function DoctorTabs() {
  const screenOptions = useTabScreenOptions();
  return (
    <Tabs screenOptions={screenOptions} tabBar={renderTabBar}>
      <Tabs.Screen name="today" options={{ title: t('tab.today'), tabBarIcon: tabIcon('today', 'today-outline') }} />
      <Tabs.Screen name="queue" options={{ title: t('tab.queue'), tabBarIcon: tabIcon('people', 'people-outline') }} />
      <Tabs.Screen name="schedule" options={{ title: t('tab.schedule'), tabBarIcon: tabIcon('calendar', 'calendar-outline') }} />
      <Tabs.Screen name="profile" options={{ title: t('tab.profile'), tabBarIcon: tabIcon('person-circle', 'person-circle-outline') }} />
    </Tabs>
  );
}
