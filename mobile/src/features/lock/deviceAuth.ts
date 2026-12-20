import * as LocalAuthentication from 'expo-local-authentication';
import { Platform } from 'react-native';

import { t } from '@/i18n';

export type DeviceAuthResult = 'ok' | 'failed' | 'lockout' | 'noScreenLock';

/** True when the phone has a PIN, pattern, password, fingerprint or face set up. */
export async function phoneHasScreenLock(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    return (await LocalAuthentication.getEnrolledLevelAsync()) !== LocalAuthentication.SecurityLevel.NONE;
  } catch {
    return false;
  }
}

/** Shows the phone's own unlock page: fingerprint or face, with the phone PIN as fallback. Never throws. */
export async function confirmPhoneOwner(): Promise<DeviceAuthResult> {
  try {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: t('lock.prompt'),
      cancelLabel: t('common.cancel'),
      disableDeviceFallback: false,
    });
    if (result.success) return 'ok';
    if (result.error === 'lockout') return 'lockout';
    if (result.error === 'passcode_not_set' || result.error === 'not_enrolled') return 'noScreenLock';
    return 'failed';
  } catch {
    return 'failed';
  }
}
