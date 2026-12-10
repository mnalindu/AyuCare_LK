import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { Pressable, Text } from 'react-native';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn(), dismissTo: jest.fn() },
  useLocalSearchParams: jest.fn(() => ({})),
  useIsFocused: () => true,
  Redirect: () => null,
}));

import { ApiError } from '@/api/errors';
import { mockApi } from '@/api/mock';
import { claimErrorMessage, signInErrorMessage } from '@/features/shared/authErrors';
import { claimAccountSchema, claimVerifySchema, profileSchema } from '@/features/shared/validation';
import { useSession, WrongRoleError } from '@/session/session';
import { tokenStore } from '@/session/tokenStore';

import { setupMock } from '../helpers';
import { makeQueryClient, renderWithProviders } from '../render';

describe('P1 validation', () => {
  it('requires 10+ chars with a number and a matching confirmation', () => {
    expect(claimAccountSchema.safeParse({ email: 'a@example.com', password: 'short1', confirmPassword: 'short1' }).success).toBe(false);
    expect(
      claimAccountSchema.safeParse({ email: 'a@example.com', password: 'longpassword', confirmPassword: 'longpassword' }).success,
    ).toBe(false);
    const mismatch = claimAccountSchema.safeParse({ email: 'a@example.com', password: 'longpassword1', confirmPassword: 'other' });
    expect(mismatch.success).toBe(false);
    expect(mismatch.error?.issues[0]?.path).toEqual(['confirmPassword']);
    expect(
      claimAccountSchema.safeParse({ email: 'a@example.com', password: 'longpassword1', confirmPassword: 'longpassword1' }).success,
    ).toBe(true);
  });

  it('validates the clinic record step', () => {
    expect(claimVerifySchema.safeParse({ patientNumber: 'PT-010230', dateOfBirth: '1988-04-17', phone: '070 000 0001' }).success).toBe(
      true,
    );
    expect(claimVerifySchema.safeParse({ patientNumber: 'PT-010230', dateOfBirth: '1988-02-30', phone: '070 000 0001' }).success).toBe(
      false,
    );
    expect(claimVerifySchema.safeParse({ patientNumber: 'PT-010230', dateOfBirth: '1988-04-17', phone: '12345' }).success).toBe(false);
  });

  it('validates profile edits', () => {
    expect(profileSchema.safeParse({ phone: '070 000 0001', email: '', address: '' }).success).toBe(true);
    expect(profileSchema.safeParse({ phone: '070 000 0001', email: 'bad', address: '' }).success).toBe(false);
  });
});

describe('P1 error mapping', () => {
  it('never reveals which claim field failed', () => {
    const msg = 'We could not verify these details. Please check with the clinic reception.';
    expect(claimErrorMessage(new ApiError(400, 'BAD_REQUEST', 'DOB mismatch'))).toBe(msg);
    expect(claimErrorMessage(new ApiError(404, 'NOT_FOUND', 'No such patient'))).toBe(msg);
    expect(claimErrorMessage(new ApiError(0, 'NETWORK', 'x'))).toMatch(/Cannot reach/);
  });

  it('maps sign-in errors', () => {
    expect(signInErrorMessage(new ApiError(401, 'UNAUTHORIZED', 'x'))).toBe('Email or password is incorrect.');
    expect(signInErrorMessage(new WrongRoleError('Use the AyuCare staff web portal.'))).toBe('Use the AyuCare staff web portal.');
  });
});

function SessionProbe({ onReady }: { onReady: (s: ReturnType<typeof useSession>) => void }) {
  const session = useSession();
  onReady(session);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="noop" onPress={() => undefined}>
      <Text>{session.status}</Text>
    </Pressable>
  );
}

describe('P1 session', () => {
  beforeEach(async () => {
    setupMock();
    await tokenStore.clear();
  });

  it('rejects staff roles with the portal message', async () => {
    let s: ReturnType<typeof useSession> | null = null;
    await renderWithProviders(<SessionProbe onReady={(x) => (s = x)} />);
    await waitFor(() => expect(screen.getByText('signedOut')).toBeTruthy());
    await act(async () => {
      await expect(s?.signIn('DOCTOR', { email: 'reception.demo@example.com', password: 'x' })).rejects.toThrow(
        'Use the AyuCare staff web portal.',
      );
    });
    expect(tokenStore.getAccessToken()).toBeNull();
  });

  it('sign-out clears SecureStore and the query cache', async () => {
    const client = makeQueryClient();
    let s: ReturnType<typeof useSession> | null = null;
    await renderWithProviders(<SessionProbe onReady={(x) => (s = x)} />, client);
    await waitFor(() => expect(screen.getByText('signedOut')).toBeTruthy());
    await act(async () => {
      await s?.signInDemo('PATIENT');
    });
    expect(screen.getByText('signedIn')).toBeTruthy();
    client.setQueryData(['patient', 'profile'], { secret: true });
    expect(tokenStore.getAccessToken()).not.toBeNull();
    await act(async () => {
      await s?.signOut();
    });
    expect(screen.getByText('signedOut')).toBeTruthy();
    expect(tokenStore.getAccessToken()).toBeNull();
    expect(client.getQueryData(['patient', 'profile'])).toBeUndefined();
  });

  it('restores the session after an app restart', async () => {
    await renderWithProviders(<SessionProbe onReady={() => undefined} />);
    await waitFor(() => expect(screen.getByText('signedOut')).toBeTruthy());
    const res = await mockApi.auth.demoLogin('PATIENT');
    await tokenStore.save({ accessToken: res.accessToken, refreshToken: res.refreshToken }, res.user);
    screen.unmount();
    await renderWithProviders(<SessionProbe onReady={() => undefined} />);
    await waitFor(() => expect(screen.getByText('signedIn')).toBeTruthy());
    await fireEvent.press(screen.getByRole('button', { name: 'noop' }));
  });
});
