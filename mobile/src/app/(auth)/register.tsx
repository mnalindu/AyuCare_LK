import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { View } from 'react-native';

import { api } from '@/api';
import { AppText, Button, Card, Screen, TextField, useToast } from '@/components';
import { claimErrorMessage } from '@/features/shared/authErrors';
import {
  claimAccountSchema,
  claimVerifySchema,
  type ClaimAccountValues,
  type ClaimVerifyValues,
} from '@/features/shared/validation';
import { t } from '@/i18n';
import { createThemedStyles, radius, spacing } from '@/theme';

export default function RegisterScreen() {
  const styles = useStyles();
  const toast = useToast();
  const [step, setStep] = useState<1 | 2>(1);
  const [verified, setVerified] = useState<ClaimVerifyValues | null>(null);
  const [error, setError] = useState<string | null>(null);

  const verifyForm = useForm<ClaimVerifyValues>({
    resolver: zodResolver(claimVerifySchema),
    defaultValues: { patientNumber: '', dateOfBirth: '', phone: '' },
  });
  const accountForm = useForm<ClaimAccountValues>({
    resolver: zodResolver(claimAccountSchema),
    defaultValues: { email: '', password: '', confirmPassword: '' },
  });

  const onVerify = verifyForm.handleSubmit(async (values) => {
    setError(null);
    try {
      await api.auth.claimVerify(values);
      setVerified(values);
      setStep(2);
    } catch (e) {
      setError(claimErrorMessage(e));
    }
  });

  const onCreate = accountForm.handleSubmit(async (values) => {
    if (!verified) return;
    setError(null);
    try {
      await api.auth.claimAccount({ ...verified, email: values.email, password: values.password });
      toast.show(t('register.success'));
      router.replace('/sign-in');
    } catch (e) {
      setError(claimErrorMessage(e));
    }
  });

  const ve = verifyForm.formState.errors;
  const ae = accountForm.formState.errors;

  return (
    <Screen edges={['left', 'right', 'bottom']}>
      <AppText variant="caption" color="textMuted">
        {t('register.stepOf', { step })}
      </AppText>
      <Card>
        <AppText variant="heading" accessibilityRole="header">
          {step === 1 ? t('register.step1Title') : t('register.step2Title')}
        </AppText>
        <AppText variant="body" color="textMuted">
          {step === 1 ? t('register.step1Body') : t('register.step2Body')}
        </AppText>

        {step === 1 ? (
          <>
            <Controller
              control={verifyForm.control}
              name="patientNumber"
              render={({ field }) => (
                <TextField
                  label={t('register.patientNumber')}
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  error={ve.patientNumber?.message}
                  autoCapitalize="characters"
                  placeholder="PT-010230"
                />
              )}
            />
            <Controller
              control={verifyForm.control}
              name="dateOfBirth"
              render={({ field }) => (
                <TextField
                  label={t('register.dob')}
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  error={ve.dateOfBirth?.message}
                  keyboardType="numbers-and-punctuation"
                  placeholder="1990-01-31"
                  maxLength={10}
                />
              )}
            />
            <Controller
              control={verifyForm.control}
              name="phone"
              render={({ field }) => (
                <TextField
                  label={t('register.phone')}
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  error={ve.phone?.message}
                  keyboardType="phone-pad"
                  autoComplete="tel"
                  placeholder="07X XXX XXXX"
                />
              )}
            />
          </>
        ) : (
          <>
            <Controller
              control={accountForm.control}
              name="email"
              render={({ field }) => (
                <TextField
                  label={t('register.email')}
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  error={ae.email?.message}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                />
              )}
            />
            <Controller
              control={accountForm.control}
              name="password"
              render={({ field }) => (
                <TextField
                  label={t('register.password')}
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  error={ae.password?.message}
                  helper={t('register.passwordHelp')}
                  secure
                  autoCapitalize="none"
                  textContentType="newPassword"
                />
              )}
            />
            <Controller
              control={accountForm.control}
              name="confirmPassword"
              render={({ field }) => (
                <TextField
                  label={t('register.confirmPassword')}
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  error={ae.confirmPassword?.message}
                  secure
                  autoCapitalize="none"
                  textContentType="newPassword"
                />
              )}
            />
          </>
        )}

        {error ? (
          <View style={styles.error} accessibilityRole="alert" accessibilityLiveRegion="assertive">
            <AppText variant="label" color="danger">
              {error}
            </AppText>
          </View>
        ) : null}

        {step === 1 ? (
          <Button label={t('register.verify')} onPress={() => onVerify()} loading={verifyForm.formState.isSubmitting} />
        ) : (
          <>
            <Button label={t('register.create')} onPress={() => onCreate()} loading={accountForm.formState.isSubmitting} />
            <Button
              label={t('common.back')}
              onPress={() => {
                setStep(1);
                setError(null);
              }}
              variant="ghost"
              disabled={accountForm.formState.isSubmitting}
            />
          </>
        )}
      </Card>
    </Screen>
  );
}

const useStyles = createThemedStyles(({ colors }) => ({
  error: { backgroundColor: colors.dangerBg, borderRadius: radius.input, padding: spacing.md },
}));
