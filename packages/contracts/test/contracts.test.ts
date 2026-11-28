import { describe, expect, it } from 'vitest';
import {
  appConfigContract,
  authContract,
  ERROR_CODES,
  RealtimeEventSchema,
  usersContract,
} from '../src/index.js';

describe('@tulpar/contracts', () => {
  it('defines canonical endpoints and error codes', () => {
    expect(authContract.login.path).toBe('/api/v1/auth/login');
    expect(usersContract.me.path).toBe('/api/v1/users/me');
    expect(appConfigContract.get.path).toBe('/api/v1/app-config');
    expect(ERROR_CODES.UNIQUE_VIOLATION).toBe('UNIQUE_VIOLATION');
  });

  it('validates realtime discriminated events', () => {
    const valid = RealtimeEventSchema.safeParse({
      type: 'entitlement.updated',
      entity: 'entitlement',
      userId: 'u1',
      payload: {
        isActive: true,
        plan: 'pro',
        productId: 'pro_monthly',
        expiresAt: null,
      },
    });
    expect(valid.success).toBe(true);
  });
});
