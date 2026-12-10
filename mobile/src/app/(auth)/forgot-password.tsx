import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';

import { api } from '@/api';
import { AppText, Button, Card, Screen, TextField } from '@/components';
import { forgotSchema, type ForgotValues } from '@/features/shared/validation';
import { t } from '@/i18n';

export default function ForgotPasswordScreen() {
  const [sent, setSent] = useState(false);
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotValues>({ resolver: zodResolver(forgotSchema), defaultValues: { email: '' } });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await api.auth.forgotPassword(values.email);
    } catch {
      // Same message whatever happens, so the screen never reveals whether an account exists.
    }
    setSent(true);
  });

  return (
    <Screen edges={['left', 'right', 'bottom']}>
      <Card>
        {sent ? (
          <>
            <AppText variant="body" accessibilityLiveRegion="polite">
              {t('forgot.sent')}
            </AppText>
            <Button label={t('common.back')} onPress={() => router.back()} variant="outline" />
          </>
        ) : (
          <>
            <AppText variant="body" color="textMuted">
              {t('forgot.body')}
            </AppText>
            <Controller
              control={control}
              name="email"
              render={({ field }) => (
                <TextField
                  label={t('auth.email')}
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
            <Button label={t('forgot.submit')} onPress={() => onSubmit()} loading={isSubmitting} />
          </>
        )}
      </Card>
    </Screen>
  );
}
