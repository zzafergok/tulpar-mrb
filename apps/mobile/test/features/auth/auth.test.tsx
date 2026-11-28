import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ApiClientError } from '@tulpar/api-client';
import { ERROR_CODES } from '@tulpar/contracts';
import { render } from '@testing-library/react-native';
import React from 'react';
import { I18nextProvider } from 'react-i18next';
import { toErrorKey } from '@/core/errors/api-error-map';
import { i18n } from '@/core/i18n';
import { SignInScreen } from '@/features/auth';

describe('auth feature (tulpar-mrb)', () => {
  it('maps API client error codes to i18n keys', () => {
    expect(
      toErrorKey(
        new ApiClientError({ status: 401, code: ERROR_CODES.INVALID_CREDENTIALS, message: 'Bad' }),
      ),
    ).toBe('errors:auth.invalidCredential');
    expect(toErrorKey(new Error('other'))).toBe('errors:unknown');
  });

  it('renders SignInScreen form controls', async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { gcTime: 0 } } });
    const { getByText } = await render(
      <I18nextProvider i18n={i18n}>
        <QueryClientProvider client={qc}>
          <SignInScreen />
        </QueryClientProvider>
      </I18nextProvider>,
    );
    expect(getByText('Giriş Yap')).toBeTruthy();
    expect(getByText('E-posta ile Giriş Yap')).toBeTruthy();
    qc.clear();
  });
});
