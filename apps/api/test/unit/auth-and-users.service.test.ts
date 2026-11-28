import { describe, expect, it, vi } from 'vitest';
import { hashRefreshToken } from '../../src/core/auth/jwt.js';
import { UnauthorizedError } from '../../src/core/errors/http-errors.js';
import { AuthService } from '../../src/modules/auth/auth.service.js';
import { UsersService } from '../../src/modules/users/users.service.js';

describe('AuthService & UsersService (unit)', () => {
  it('revokes entire token family when a revoked refresh token is reused', async () => {
    const revokeFamily = vi.fn().mockResolvedValue({ count: 2 });
    const repo = {
      findSessionByHash: vi.fn().mockResolvedValue({
        id: 'sess-1',
        familyId: 'fam-1',
        revokedAt: new Date(),
        expiresAt: new Date(Date.now() + 10_000),
        user: {
          id: 'u-1',
          email: 'a@tulpar.dev',
          displayName: 'A',
          photoUrl: null,
          locale: 'tr',
          role: 'user',
          isAnonymous: false,
          emailVerified: true,
          deletedAt: null,
          entitlement: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      }),
      revokeFamily,
    };

    const service = new AuthService(
      repo as never,
      {} as never,
      { sendMail: vi.fn() } as never,
      { log: vi.fn() } as never,
    );

    await expect(service.refresh('reused-token')).rejects.toBeInstanceOf(UnauthorizedError);
    expect(repo.findSessionByHash).toHaveBeenCalledWith(hashRefreshToken('reused-token'));
    expect(revokeFamily).toHaveBeenCalledWith('fam-1');
  });

  it('publishes profile.updated event on updateMe', async () => {
    const now = new Date();
    const usersRepo = {
      findByIdOwned: vi.fn(),
      updateOwned: vi.fn().mockResolvedValue({
        id: 'u-1',
        email: 'a@tulpar.dev',
        displayName: 'Updated',
        photoUrl: null,
        locale: 'en',
        role: 'user',
        isAnonymous: false,
        emailVerified: true,
        entitlement: null,
        createdAt: now,
        updatedAt: now,
      }),
      softDeleteOwned: vi.fn(),
    };
    const pubsub = { publish: vi.fn().mockResolvedValue(undefined) };

    const service = new UsersService(usersRepo as never, {} as never, pubsub as never);
    const dto = await service.updateMe('u-1', { displayName: 'Updated', locale: 'en' });

    expect(dto.displayName).toBe('Updated');
    expect(pubsub.publish).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'profile.updated',
        userId: 'u-1',
      }),
    );
  });
});
