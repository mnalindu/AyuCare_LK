import { zodResolver } from '@hookform/resolvers/zod';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { View } from 'react-native';

import { isMockMode } from '@/api';
import { AppText, AyuCareLogo, Button, Card, Screen, TextField } from '@/components';
import { SampleBadge } from '@/features/directory/components';
import { useBranchLabel } from '@/features/directory/hooks';
import { signInErrorMessage } from '@/features/shared/authErrors';
import { signInSchema, type SignInValues } from '@/features/shared/validation';
import { t } from '@/i18n';
import { BACK_TO_HOME_LABEL, goBackOrHome, useHardwareBackOrHome } from '@/lib/navigation/goBackOrHome';
import { useBranch } from '@/session/branch';
import { useSession } from '@/session/session';
import { createThemedStyles, radius, spacing, useTheme } from '@/theme';

/** "Signing in to Hemas Hospitals — Thalawathugoda" with a Change link (opens the hospital picker). */
function BranchBanner() {
  const styles = useStyles();
  const { colors, iconSize } = useTheme();
  const label = useBranchLabel();
  if (!label.full) return null;
  return (
    <View style={styles.banner} testID="sign-in-branch">
      <Ionicons name="business-outline" size={iconSize.md} color={colors.primary} />
      <View style={styles.flex}>
        <AppText variant="label" accessibilityRole="header">
          {t('branch.signingInTo', { name: label.full })}
        </AppText>
        <SampleBadge show={label.isSample} />
      </View>
      <Button
        label={t('branch.change')}
        accessibilityLabel={t('branch.changeLabel', { name: label.full })}
        onPress={() => router.push('/branch-picker')}
        variant="ghost"
        block={false}
        testID="sign-in-change-branch"
      />
    </View>
  );
}

export default function SignInScreen() {
  const styles = useStyles();
  const { branch, ready: branchReady } = useBranch();
  const { signIn, signInDemo, notice, clearNotice } = useSession();
  const [formError, setFormError] = useState<string | null>(null);
  const [demoPending, setDemoPending] = useState(false);
  useHardwareBackOrHome();

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignInValues>({ resolver: zodResolver(signInSchema), defaultValues: { email: '', password: '' } });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    clearNotice();
    try {
      await signIn(values);
    } catch (error) {
      setFormError(signInErrorMessage(error));
    }
  });

  const onDemo = async () => {
    setFormError(null);
    clearNotice();
    setDemoPending(true);
    try {
      await signInDemo();
    } catch (error) {
      setFormError(signInErrorMessage(error));
    } finally {
      setDemoPending(false);
    }
  };

  const message = formError ?? notice;
  const busy = isSubmitting || demoPending;

  // Every account belongs to one hospital branch: choose it before signing in.
  if (branchReady && !branch) return <Redirect href={{ pathname: '/branch-picker', params: { next: 'sign-in' } }} />;

  return (
    <Screen>
      <Button
        label={t('common.back')}
        accessibilityLabel={BACK_TO_HOME_LABEL}
        onPress={goBackOrHome}
        variant="ghost"
        icon="arrow-back"
        block={false}
        style={styles.back}
        testID="sign-in-back"
      />
      <BranchBanner />
      <View style={styles.brand}>
        <View style={styles.logo} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <AyuCareLogo size={56} variant="mark" />
        </View>
        <AppText variant="title" accessibilityRole="header">
          {t('app.name')}
        </AppText>
        <AppText variant="body" color="textMuted" align="center">
          {t('auth.subtitle')}
        </AppText>
      </View>

      <Card>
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
              textContentType="username"
              returnKeyType="next"
            />
          )}
        />
        <Controller
          control={control}
          name="password"
          render={({ field }) => (
            <TextField
              label={t('auth.password')}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={errors.password?.message}
              secure
              autoCapitalize="none"
              autoComplete="password"
              textContentType="password"
              returnKeyType="go"
              onSubmitEditing={() => onSubmit()}
            />
          )}
        />

        {message ? (
          <View style={styles.error} accessibilityRole="alert" accessibilityLiveRegion="assertive">
            <AppText variant="label" color="danger">
              {message}
            </AppText>
          </View>
        ) : null}

        <Button label={t('auth.submit')} onPress={() => onSubmit()} loading={isSubmitting} disabled={busy} testID="sign-in-submit" />

        <View style={styles.links}>
          <Button label={t('auth.forgot')} onPress={() => router.push('/forgot-password')} variant="ghost" block={false} />
          <Button label={t('auth.createAccount')} onPress={() => router.push('/register')} variant="ghost" block={false} />
        </View>
      </Card>

      {isMockMode ? (
        <Card tone="muted">
          <AppText variant="caption" color="textMuted">
            {t('auth.demoHint')}
          </AppText>
          <Button
            label={t('auth.demoPatient')}
            onPress={() => onDemo()}
            variant="secondary"
            icon="person-outline"
            loading={demoPending}
            disabled={busy}
            testID="demo-patient"
          />
        </Card>
      ) : null}
    </Screen>
  );
}

const useStyles = createThemedStyles(({ colors }) => ({
  back: { alignSelf: 'flex-start', marginTop: spacing.sm },
  brand: { alignItems: 'center', gap: spacing.xs, marginTop: spacing.xl, marginBottom: spacing.sm },
  logo: { marginBottom: spacing.sm },
  error: { backgroundColor: colors.dangerBg, borderRadius: radius.input, padding: spacing.md },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
    paddingLeft: spacing.md,
    borderRadius: radius.card,
    backgroundColor: colors.primarySoft,
  },
  flex: { flex: 1, alignItems: 'flex-start', gap: spacing.xxs, paddingVertical: spacing.sm },
  links: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
}));
