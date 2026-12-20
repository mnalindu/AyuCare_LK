import { Tabs } from 'expo-router/js-tabs';

import { renderTabBar, tabIcon, useTabScreenOptions } from '@/features/shared/navigation';
import { t } from '@/i18n';

export default function PatientTabs() {
  const screenOptions = useTabScreenOptions();
  return (
    <Tabs screenOptions={screenOptions} tabBar={renderTabBar}>
      <Tabs.Screen name="home" options={{ title: t('tab.home'), tabBarIcon: tabIcon('home', 'home-outline') }} />
      <Tabs.Screen
        name="appointments"
        options={{ title: t('tab.appointments'), tabBarIcon: tabIcon('calendar', 'calendar-outline') }}
      />
      <Tabs.Screen name="health" options={{ title: t('tab.health'), tabBarIcon: tabIcon('heart', 'heart-outline') }} />
      <Tabs.Screen name="queue" options={{ title: t('tab.queue'), tabBarIcon: tabIcon('people', 'people-outline') }} />
      <Tabs.Screen name="profile" options={{ title: t('tab.profile'), tabBarIcon: tabIcon('person-circle', 'person-circle-outline') }} />
    </Tabs>
  );
}
