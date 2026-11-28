import { ApiClientError } from '@tulpar/api-client';
import { ERROR_CODES } from '@tulpar/contracts';

const API_ERROR_MAP: Record<string, string> = {
  [ERROR_CODES.INVALID_CREDENTIALS]: 'errors:auth.invalidCredential',
  [ERROR_CODES.EMAIL_ALREADY_IN_USE]: 'errors:auth.emailInUse',
  [ERROR_CODES.UNIQUE_VIOLATION]: 'errors:auth.emailInUse',
  [ERROR_CODES.UNAUTHORIZED]: 'errors:sessionExpired',
  [ERROR_CODES.TOKEN_EXPIRED]: 'errors:sessionExpired',
  [ERROR_CODES.TOKEN_REUSE_DETECTED]: 'errors:sessionExpired',
  [ERROR_CODES.FORBIDDEN]: 'errors:permissionDenied',
  [ERROR_CODES.VALIDATION_ERROR]: 'errors:validation',
  [ERROR_CODES.RATE_LIMITED]: 'errors:auth.tooManyRequests',
};

export function toErrorKey(error: unknown): string {
  if (error instanceof ApiClientError) {
    return API_ERROR_MAP[error.code] ?? 'errors:unknown';
  }
  return 'errors:unknown';
}
