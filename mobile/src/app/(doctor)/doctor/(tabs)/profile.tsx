import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppText,
  Avatar,
  Button,
  Card,
  ConfirmSheet,
  Divider,
  ErrorState,
  KeyValueRow,
  ListRow,
  SampleDataNote,
  Screen,
  SkeletonCard,
} from '@/components';
import { APP_VERSION } from '@/config';
import { BranchAboutNote } from '@/features/directory/components';
import { useDoctorProfile } from '@/features/doctor/hooks';
import { t } from '@/i18n';
import { stripDoctorTitle } from '@/lib/format';
import { useSession } from '@/session/session';
import { spacing } from '@/theme';

export default function DoctorProfileScreen() {
  const profile = useDoctorProfile();
  const { signOut } = useSession();
  const [confirm, setConfirm] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const p = profile.data;

  return (
    <Screen title={t('profile.title')} refreshing={profile.isRefetching && !profile.isLoading} onRefresh={() => profile.refetch()}>
      {profile.isLoading ? (
        <SkeletonCard lines={4} withBadge={false} />
      ) : profile.isError && !p ? (
        <ErrorState error={profile.error} onRetry={() => profile.refetch()} retrying={profile.isRefetching} />
      ) : p ? (
        <Card>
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

      <Card style={styles.menu}>
        <ListRow title={t('account.switchHospital')} onPress={() => router.push('/branch-picker')} testID="profile-switch-hospital" />
        <Divider />
        <ListRow title={t('password.changeTitle')} onPress={() => router.push('/change-password')} />
        <Divider />
        <ListRow title={t('profile.privacy')} onPress={() => router.push('/privacy')} />
        <Divider />
        <ListRow title={t('profile.credits')} onPress={() => router.push('/credits')} testID="profile-credits" />
        <Divider />
        <ListRow title={t('common.version', { version: APP_VERSION })} />
        <SampleDataNote />
        <BranchAboutNote />
      </Card>

      <Button label={t('auth.signOut')} variant="outline" icon="log-out-outline" onPress={() => setConfirm(true)} />

      <ConfirmSheet
        visible={confirm}
        title={t('auth.signOutConfirmTitle')}
        body={t('auth.signOutConfirmBody')}
        confirmLabel={t('auth.signOut')}
        destructive
        loading={signingOut}
        onConfirm={async () => {
          setSigningOut(true);
          await signOut();
        }}
        onCancel={() => setConfirm(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  menu: { padding: 0, gap: 0, overflow: 'hidden' },
});
