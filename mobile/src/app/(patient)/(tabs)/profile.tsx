import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { View } from 'react-native';

import { errorMessage } from '@/api/errors';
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
  OfflineWriteNote,
  SampleDataNote,
  Screen,
  SectionHeader,
  SkeletonCard,
  TextField,
  useToast,
} from '@/components';
import { useProfile, useUpdateProfile } from '@/features/patient/hooks';
import { profileSchema, type ProfileValues } from '@/features/shared/validation';
import { APP_VERSION } from '@/config';
import { BranchAboutNote } from '@/features/directory/components';
import { t } from '@/i18n';
import { formatDate } from '@/lib/datetime';
import { useIsOnline } from '@/lib/hooks';
import { useSession } from '@/session/session';
import { createThemedStyles, radius, spacing } from '@/theme';

export default function PatientProfile() {
  const styles = useStyles();
  const profile = useProfile();
  const update = useUpdateProfile();
  const { signOut } = useSession();
  const toast = useToast();
  const online = useIsOnline();
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<ProfileValues>({ resolver: zodResolver(profileSchema), defaultValues: { phone: '', email: '', address: '' } });

  const p = profile.data;
  useEffect(() => {
    if (p) reset({ phone: p.phone, email: p.email ?? '', address: p.address ?? '' });
  }, [p, reset]);

  const onSave = handleSubmit((values) => {
    setSaveError(null);
    update.mutate(values, {
      onSuccess: (saved) => {
        reset({ phone: saved.phone, email: saved.email ?? '', address: saved.address ?? '' });
        toast.show(t('profile.saved'));
      },
      onError: (e) => setSaveError(errorMessage(e)),
    });
  });

  const onSignOut = async () => {
    setSigningOut(true);
    await signOut();
  };

  return (
    <Screen title={t('profile.title')} refreshing={profile.isRefetching && !profile.isLoading} onRefresh={() => profile.refetch()}>
      {profile.isLoading ? (
        <>
          <SkeletonCard lines={3} withBadge={false} />
          <SkeletonCard lines={3} withBadge={false} />
        </>
      ) : profile.isError && !p ? (
        <ErrorState error={profile.error} onRetry={() => profile.refetch()} retrying={profile.isRefetching} />
      ) : p ? (
        <>
          <Card>
            <View style={styles.head}>
              <Avatar name={p.fullName} size={56} />
              <View style={styles.flex}>
                <AppText variant="heading">{p.fullName}</AppText>
                <AppText variant="caption" color="textMuted" tabular>
                  {p.patientNumber}
                </AppText>
              </View>
            </View>
            <SectionHeader title={t('profile.personal')} />
            <KeyValueRow label={t('profile.name')} value={p.fullName} />
            <KeyValueRow label={t('profile.patientNumber')} value={p.patientNumber} />
            <KeyValueRow label={t('profile.dob')} value={formatDate(p.dateOfBirth, 'medium')} />
            <AppText variant="caption" color="textMuted">
              {t('profile.contactClinic')}
            </AppText>
          </Card>

          <Card>
            <SectionHeader title={t('profile.contact')} />
            <Controller
              control={control}
              name="phone"
              render={({ field }) => (
                <TextField
                  label={t('profile.phone')}
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  error={errors.phone?.message}
                  keyboardType="phone-pad"
                  autoComplete="tel"
                />
              )}
            />
            <Controller
              control={control}
              name="email"
              render={({ field }) => (
                <TextField
                  label={t('profile.email')}
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  error={errors.email?.message}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                />
              )}
            />
            <Controller
              control={control}
              name="address"
              render={({ field }) => (
                <TextField
                  label={t('profile.address')}
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  error={errors.address?.message}
                  multiline
                  optional
                  maxLength={200}
                />
              )}
            />
            {saveError ? (
              <View style={styles.error} accessibilityRole="alert">
                <AppText variant="label" color="danger">
                  {saveError}
                </AppText>
              </View>
            ) : null}
            <OfflineWriteNote />
            <Button
              label={t('common.save')}
              onPress={() => onSave()}
              loading={update.isPending}
              disabled={!isDirty || !online}
              testID="save-profile"
            />
          </Card>
        </>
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

      <Button label={t('auth.signOut')} variant="outline" icon="log-out-outline" onPress={() => setConfirmSignOut(true)} />

      <ConfirmSheet
        visible={confirmSignOut}
        title={t('auth.signOutConfirmTitle')}
        body={t('auth.signOutConfirmBody')}
        confirmLabel={t('auth.signOut')}
        destructive
        loading={signingOut}
        onConfirm={onSignOut}
        onCancel={() => setConfirmSignOut(false)}
      />
    </Screen>
  );
}

const useStyles = createThemedStyles(({ colors }) => ({
  flex: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  menu: { padding: 0, gap: 0, overflow: 'hidden' },
  error: { backgroundColor: colors.dangerBg, borderRadius: radius.input, padding: spacing.md },
}));
