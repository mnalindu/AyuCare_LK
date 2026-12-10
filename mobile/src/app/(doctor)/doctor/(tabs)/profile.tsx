import { View } from 'react-native';

import { AppText, Avatar, Card, ErrorState, KeyValueRow, SkeletonCard } from '@/components';
import { useDoctorProfile } from '@/features/doctor/hooks';
import { AboutSection, SettingsSection, SignOutSection } from '@/features/shared/ProfileSections';
import { TabScreen } from '@/features/shared/TabScreen';
import { t } from '@/i18n';
import { stripDoctorTitle } from '@/lib/format';
import { createThemedStyles } from '@/theme';

export default function DoctorProfileScreen() {
  const profile = useDoctorProfile();
  const styles = useStyles();
  const p = profile.data;

  return (
    <TabScreen title={t('profile.title')} refreshing={profile.isRefetching && !profile.isLoading} onRefresh={() => profile.refetch()}>
      {profile.isLoading ? (
        <SkeletonCard lines={4} withBadge={false} />
      ) : profile.isError && !p ? (
        <ErrorState error={profile.error} onRetry={() => profile.refetch()} retrying={profile.isRefetching} />
      ) : p ? (
        <Card testID="profile-account-card">
          <View style={styles.head}>
            <Avatar name={p.fullName} size={56} />
            <View style={styles.flex}>
              <AppText variant="heading">{t('common.dr', { name: stripDoctorTitle(p.fullName) })}</AppText>
              {p.specialty ? (
                <AppText variant="body" color="textMuted">
                  {p.specialty}
                </AppText>
              ) : null}
            </View>
          </View>
          {/* Display only what the API returns; never claim verification. */}
          {p.specialty ? <KeyValueRow label={t('profile.specialty')} value={p.specialty} /> : null}
          {p.registrationNumber ? <KeyValueRow label={t('profile.registration')} value={p.registrationNumber} /> : null}
          {p.phone ? <KeyValueRow label={t('profile.phone')} value={p.phone} /> : null}
          {p.email ? <KeyValueRow label={t('profile.email')} value={p.email} /> : null}
          <AppText variant="caption" color="textMuted">
            {t('profile.doctorReadOnly')}
          </AppText>
        </Card>
      ) : null}

      <SettingsSection />
      <AboutSection />
      <SignOutSection />
    </TabScreen>
  );
}

const useStyles = createThemedStyles(({ spacing }) => ({
  flex: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
}));
