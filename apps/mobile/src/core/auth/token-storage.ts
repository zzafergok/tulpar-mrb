import * as SecureStore from 'expo-secure-store';

const ACCESS_TOKEN_KEY = 'tulpar.accessToken';
const REFRESH_TOKEN_KEY = 'tulpar.refreshToken';

let memoryAccessToken: string | null = null;

export const tokenStorage = {
  async getAccessToken(): Promise<string | null> {
    if (memoryAccessToken) return memoryAccessToken;
    memoryAccessToken = await SecureStore.getItemAsync(ACCESS_TOKEN_KEY);
    return memoryAccessToken;
  },

  async getRefreshToken(): Promise<string | null> {
    return SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
  },

  async saveTokens(accessToken: string, refreshToken: string): Promise<void> {
    memoryAccessToken = accessToken;
    await Promise.all([
      SecureStore.setItemAsync(ACCESS_TOKEN_KEY, accessToken),
      SecureStore.setItemAsync(REFRESH_TOKEN_KEY, refreshToken),
    ]);
  },

  async clear(): Promise<void> {
    memoryAccessToken = null;
    await Promise.all([
      SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY),
      SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),
    ]);
  },
};
