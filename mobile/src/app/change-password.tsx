import { zodResolver } from '@hookform/resolvers/zod';
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { View } from 'react-native';

import { api, isApiError } from '@/api';
import { errorMessage } from '@/api/errors';
import { AppText, Button, Card, OfflineWriteNote, Screen, TextField, useToast } from '@/components';
import { changePasswordSchema, type ChangePasswordValues } from '@/features/shared/validation';
import { t } from '@/i18n';
import { useIsOnline } from '@/lib/hooks';
import { useSession } from '@/session/session';
import { createThemedStyles, radius, spacing } from '@/theme';

export default function ChangePasswordScreen() {
  const styles = useStyles();
  const { status } = useSession();
  const toast = useToast();
  const online = useIsOnline();
  const [error, setError] = useState<string | null>(null);
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  if (status === 'signedOut') return <Redirect href="/sign-in" />;

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    try {
      await api.auth.changePassword(values.currentPassword, values.newPassword);
      toast.show(t('password.changed'));
      router.back();
    } catch (e) {
      setError(isApiError(e) && e.reason === 'WRONG_PASSWORD' ? t('password.wrongCurrent') : errorMessage(e));
    }
  });

  return (
    <Screen edges={['left', 'right', 'bottom']}>
      <Card>
        <Controller
          control={control}
          name="currentPassword"
          render={({ field }) => (
            <TextField
              label={t('password.current')}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={errors.currentPassword?.message}
              secure
              autoCapitalize="none"
              textContentType="password"
            />
          )}
        />
        <Controller
          control={control}
          name="newPassword"
          render={({ field }) => (
            <TextField
              label={t('password.new')}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={errors.newPassword?.message}
              helper={t('register.passwordHelp')}
              secure
              autoCapitalize="none"
              textContentType="newPassword"
            />
          )}
        />
        <Controller
          control={control}
          name="confirmPassword"
          render={({ field }) => (
            <TextField
              label={t('password.confirm')}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={errors.confirmPassword?.message}
              secure
              autoCapitalize="none"
              textContentType="newPassword"
            />
          )}
        />
        {error ? (
          <View style={styles.error} accessibilityRole="alert" accessibilityLiveRegion="assertive">
            <AppText variant="label" color="danger">
              {error}
            </AppText>
          </View>
        ) : null}
        <OfflineWriteNote />
        <Button label={t('password.changeTitle')} onPress={() => onSubmit()} loading={isSubmitting} disabled={!online} />
      </Card>
    </Screen>
  );
}

const useStyles = createThemedStyles(({ colors }) => ({
  error: { backgroundColor: colors.dangerBg, borderRadius: radius.input, padding: spacing.md },
}));
