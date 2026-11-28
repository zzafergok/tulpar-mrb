import { createTulparApiClient } from '@tulpar/api-client';
import { env } from '@/config/env';
import { tokenStorage } from '@/core/auth/token-storage';
import { i18n } from '@/core/i18n';
import { getFreshAccessToken } from './auth-interceptor';

export const apiClient = createTulparApiClient({
  baseUrl: env.apiUrl,
  getAccessToken: () => tokenStorage.getAccessToken(),
  refreshAccessToken: getFreshAccessToken,
  getLocale: () => (i18n.language === 'en' ? 'en' : 'tr'),
});
