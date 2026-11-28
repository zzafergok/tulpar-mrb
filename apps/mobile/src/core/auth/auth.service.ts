import { GoogleSignin } from '@react-native-google-signin/google-signin';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import { Platform } from 'react-native';
import { apiClient } from '@/core/api/api';
import { posthogAnalytics } from '@/core/analytics/posthog';
import { sentryReporter } from '@/core/monitoring/sentry';
import { unregisterDevicePushToken } from '@/core/notifications/register-device';
import { identifyRevenueCatUser, logoutRevenueCat } from '@/core/purchases/revenuecat';
import { queryClient } from '@/core/query/query-client';
import { queryKeys } from '@/core/query/query-keys';
import { useAuthStore } from './auth.store';
import { tokenStorage } from './token-storage';

async function finalizeSession(params: {
  userId: string;
  userDto: unknown;
  accessToken: string;
  refreshToken: string;
}) {
  await tokenStorage.saveTokens(params.accessToken, params.refreshToken);
  queryClient.setQueryData(queryKeys.profile.me(), params.userDto);
  useAuthStore.getState().setSignedIn(params.userId);
  sentryReporter.setUser(params.userId);
  posthogAnalytics.identify(params.userId);
  void identifyRevenueCatUser(params.userId);
}

export const authService = {
  async signInWithEmail(email: string, password: string): Promise<void> {
    const res = await apiClient.auth.login({ body: { email: email.trim(), password } });
    await finalizeSession({
      userId: res.data.user.id,
      userDto: res.data.user,
      accessToken: res.data.tokens.accessToken,
      refreshToken: res.data.tokens.refreshToken,
    });
  },

  async signUpWithEmail(params: { email: string; password: string; displayName: string }) {
    const res = await apiClient.auth.register({ body: params });
    await finalizeSession({
      userId: res.data.user.id,
      userDto: res.data.user,
      accessToken: res.data.tokens.accessToken,
      refreshToken: res.data.tokens.refreshToken,
    });
  },

  async signInWithGoogle(): Promise<void> {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const response = await GoogleSignin.signIn();
    const idToken = response.data?.idToken;
    if (!idToken) throw new Error('Google Sign-In did not return an ID token');
    const res = await apiClient.auth.socialGoogle({ body: { idToken } });
    await finalizeSession({
      userId: res.data.user.id,
      userDto: res.data.user,
      accessToken: res.data.tokens.accessToken,
      refreshToken: res.data.tokens.refreshToken,
    });
  },

  async signInWithApple(): Promise<void> {
    if (Platform.OS !== 'ios') throw new Error('Apple Sign-In is only supported on iOS');
    const nonce = Crypto.randomUUID();
    const hashedNonce = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, nonce);
    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
      nonce: hashedNonce,
    });
    if (!credential.identityToken)
      throw new Error('Apple Sign-In did not return an identity token');
    const fullName = [credential.fullName?.givenName, credential.fullName?.familyName]
      .filter(Boolean)
      .join(' ')
      .trim();

    const res = await apiClient.auth.socialApple({
      body: {
        identityToken: credential.identityToken,
        nonce: hashedNonce,
        displayName: fullName || undefined,
        email: credential.email ?? undefined,
      },
    });
    await finalizeSession({
      userId: res.data.user.id,
      userDto: res.data.user,
      accessToken: res.data.tokens.accessToken,
      refreshToken: res.data.tokens.refreshToken,
    });
  },

  async signInAnonymously(): Promise<void> {
    const res = await apiClient.auth.anonymous({ body: {} });
    await finalizeSession({
      userId: res.data.user.id,
      userDto: res.data.user,
      accessToken: res.data.tokens.accessToken,
      refreshToken: res.data.tokens.refreshToken,
    });
  },

  async sendPasswordReset(email: string): Promise<void> {
    await apiClient.auth.forgotPassword({ body: { email }, skipAuth: true });
  },

  async signOut(): Promise<void> {
    const refreshToken = await tokenStorage.getRefreshToken();
    try {
      await unregisterDevicePushToken();
      await apiClient.auth.logout({ body: { refreshToken: refreshToken ?? undefined } });
    } catch {
      // always clear local session
    }
    await this.signOutLocal();
  },

  async signOutLocal(): Promise<void> {
    await logoutRevenueCat();
    await tokenStorage.clear();
    queryClient.clear();
    sentryReporter.setUser(null);
    posthogAnalytics.reset();
    useAuthStore.getState().setSignedOut();
  },

  async deleteAccount(): Promise<void> {
    await apiClient.users.deleteMe();
    await this.signOutLocal();
  },
};
