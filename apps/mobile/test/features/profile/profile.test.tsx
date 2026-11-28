import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { UserDto } from '@tulpar/contracts';
import { act, render, renderHook, waitFor } from '@testing-library/react-native';
import React from 'react';
import { I18nextProvider } from 'react-i18next';
import { useAuthStore } from '@/core/auth/auth.store';
import { i18n } from '@/core/i18n';
import { queryKeys } from '@/core/query/query-keys';
import { useProfile, useUpdateProfile } from '@/features/profile';
import { profileApi } from '@/features/profile/api/profile.api';
import { ProfileSummaryCard } from '@/features/profile/components/ProfileSummaryCard';

jest.mock('@/features/profile/api/profile.api', () => ({
  profileApi: {
    getMe: jest.fn(),
    updateMe: jest.fn(),
  },
}));

const mockedApi = jest.mocked(profileApi);

function createWrapper(client: QueryClient) {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <I18nextProvider i18n={i18n}>
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      </I18nextProvider>
    );
  };
}

const sampleUser: UserDto = {
  id: 'u-1',
  email: 'zafer@tulpar.dev',
  displayName: 'Initial Name',
  photoUrl: null,
  locale: 'tr',
  role: 'user',
  isAnonymous: false,
  emailVerified: true,
  entitlement: { isActive: false, plan: 'free', productId: null, expiresAt: null },
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

describe('profile feature (tulpar-mrb)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useAuthStore.getState().setSignedIn('u-1');
  });

  it('renders ProfileSummaryCard with user details', async () => {
    const { getByText } = await render(<ProfileSummaryCard profile={sampleUser} />);
    expect(getByText('Initial Name')).toBeTruthy();
    expect(getByText('zafer@tulpar.dev')).toBeTruthy();
  });

  it('fetches profile and rolls back optimistic update on error', async () => {
    const qc = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: 0 }, mutations: { retry: false } },
    });

    mockedApi.getMe.mockResolvedValue(sampleUser);
    mockedApi.updateMe.mockRejectedValueOnce(new Error('Network error'));

    const wrapper = createWrapper(qc);
    const { result: profileHook } = await renderHook(() => useProfile(), { wrapper });

    await waitFor(() => {
      expect(profileHook.current.data?.displayName).toBe('Initial Name');
    });

    const { result: updateHook } = await renderHook(() => useUpdateProfile(), { wrapper });

    await act(async () => {
      await expect(
        updateHook.current.mutateAsync({ displayName: 'Failed Name', locale: 'tr' }),
      ).rejects.toThrow('Network error');
    });

    expect(qc.getQueryData(queryKeys.profile.me())).toEqual(sampleUser);
    qc.clear();
  });
});
