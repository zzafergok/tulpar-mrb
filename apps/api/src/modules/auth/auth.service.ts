import crypto from 'node:crypto';
import {
  ERROR_CODES,
  type AuthSessionResponse,
  type AuthTokens,
  type UserDto,
} from '@tulpar/contracts';
import { config } from '../../config/index.js';
import { generateRefreshToken, hashRefreshToken, signAccessToken } from '../../core/auth/jwt.js';
import { hashPassword, verifyPassword } from '../../core/auth/password.js';
import { verifyAppleIdToken } from '../../core/auth/social/apple.js';
import { verifyGoogleIdToken } from '../../core/auth/social/google.js';
import { withTransaction, type ExtendedPrismaClient } from '../../core/database/prisma-exports.js';
import { ConflictError, UnauthorizedError } from '../../core/errors/http-errors.js';
import type { MailService } from '../../core/mail/mail.service.js';
import type { AuditService } from '../audit/index.js';
import { toUserDto, type UserWithEntitlement } from '../users/index.js';
import type { AuthRepository } from './auth.repository.js';

export class AuthService {
  constructor(
    private readonly authRepository: AuthRepository,
    private readonly prisma: ExtendedPrismaClient,
    private readonly mailService: MailService,
    private readonly auditService: AuditService,
  ) {}

  private async issueSession(
    user: UserWithEntitlement,
    deviceName?: string,
    existingFamilyId?: string,
  ): Promise<AuthSessionResponse> {
    const familyId = existingFamilyId ?? crypto.randomUUID();
    const rawRefresh = generateRefreshToken();
    const expiresAt = new Date(Date.now() + config.auth.refreshTtlDays * 24 * 60 * 60 * 1000);

    await this.authRepository.createSession({
      userId: user.id,
      familyId,
      refreshTokenHash: hashRefreshToken(rawRefresh),
      deviceName,
      expiresAt,
    });

    const role = user.role === 'admin' ? 'admin' : 'user';
    const { accessToken, expiresInSeconds } = await signAccessToken({
      sub: user.id,
      role,
      isAnonymous: user.isAnonymous,
    });

    return {
      user: toUserDto(user),
      tokens: {
        accessToken,
        refreshToken: rawRefresh,
        expiresInSeconds,
      },
    };
  }

  async register(input: {
    email: string;
    password: string;
    displayName: string;
    deviceName?: string;
  }): Promise<AuthSessionResponse> {
    const existing = await this.authRepository.findUserByEmail(input.email);
    if (existing) {
      throw new ConflictError(
        ERROR_CODES.EMAIL_ALREADY_IN_USE,
        undefined,
        'Email already registered',
      );
    }

    const passwordHash = await hashPassword(input.password);
    const session = await withTransaction(this.prisma, async () => {
      const user = await this.authRepository.createUser({
        email: input.email,
        passwordHash,
        displayName: input.displayName,
      });
      await this.auditService.log({
        userId: user.id,
        action: 'auth.register',
        entity: 'user',
        entityId: user.id,
      });
      return this.issueSession(user, input.deviceName);
    });

    await this.mailService.sendMail({
      to: input.email,
      subject: 'Welcome to TULPAR-MRB',
      text: `Hi ${input.displayName}, your account is ready.`,
    });

    return session;
  }

  async login(input: {
    email: string;
    password: string;
    deviceName?: string;
  }): Promise<AuthSessionResponse> {
    const user = await this.authRepository.findUserByEmail(input.email);
    if (!user?.passwordHash || !(await verifyPassword(user.passwordHash, input.password))) {
      throw new UnauthorizedError('Invalid email or password', ERROR_CODES.INVALID_CREDENTIALS);
    }

    return this.issueSession(user, input.deviceName);
  }

  async loginWithGoogle(input: {
    idToken: string;
    deviceName?: string;
  }): Promise<AuthSessionResponse> {
    const profile = await verifyGoogleIdToken(input.idToken);
    let user = await this.authRepository.findUserBySocialSub({
      provider: 'google',
      sub: profile.sub,
      email: profile.email,
    });

    if (!user) {
      user = await this.authRepository.createUser({
        email: profile.email,
        displayName: profile.displayName ?? 'Google User',
        emailVerified: profile.emailVerified,
        googleSub: profile.sub,
      });
    } else if (!user.googleSub) {
      user = await this.authRepository.updateUserSocialOrEmail(user.id, {
        googleSub: profile.sub,
        emailVerified: user.emailVerified || profile.emailVerified,
      });
    }

    return this.issueSession(user, input.deviceName);
  }

  async loginWithApple(input: {
    identityToken: string;
    nonce?: string;
    displayName?: string;
    email?: string;
    deviceName?: string;
  }): Promise<AuthSessionResponse> {
    const profile = await verifyAppleIdToken(input.identityToken, input.nonce);
    const resolvedEmail = profile.email ?? input.email ?? null;
    let user = await this.authRepository.findUserBySocialSub({
      provider: 'apple',
      sub: profile.sub,
      email: resolvedEmail,
    });

    if (!user) {
      user = await this.authRepository.createUser({
        email: resolvedEmail,
        displayName: input.displayName ?? 'Apple User',
        emailVerified: profile.emailVerified,
        appleSub: profile.sub,
      });
    } else if (!user.appleSub) {
      user = await this.authRepository.updateUserSocialOrEmail(user.id, {
        appleSub: profile.sub,
        ...(input.displayName && !user.displayName ? { displayName: input.displayName } : {}),
      });
    }

    return this.issueSession(user, input.deviceName);
  }

  async loginAnonymously(deviceName?: string): Promise<AuthSessionResponse> {
    const user = await this.authRepository.createUser({
      isAnonymous: true,
      displayName: 'Guest',
    });
    return this.issueSession(user, deviceName);
  }

  async linkEmail(
    userId: string,
    input: { email: string; password: string; displayName: string },
  ): Promise<UserDto> {
    const existing = await this.authRepository.findUserByEmail(input.email);
    if (existing && existing.id !== userId) {
      throw new ConflictError(ERROR_CODES.EMAIL_ALREADY_IN_USE);
    }

    const passwordHash = await hashPassword(input.password);
    const updated = await this.authRepository.updateUserSocialOrEmail(userId, {
      email: input.email,
      passwordHash,
      displayName: input.displayName,
      isAnonymous: false,
    });
    return toUserDto(updated);
  }

  async refresh(refreshToken: string): Promise<AuthTokens> {
    const tokenHash = hashRefreshToken(refreshToken);
    const session = await this.authRepository.findSessionByHash(tokenHash);

    if (!session || session.user.deletedAt) {
      throw new UnauthorizedError('Invalid refresh token', ERROR_CODES.TOKEN_EXPIRED);
    }

    if (session.revokedAt) {
      // Reuse detection: invalidate the entire token family immediately
      await this.authRepository.revokeFamily(session.familyId);
      throw new UnauthorizedError('Refresh token reuse detected', ERROR_CODES.TOKEN_REUSE_DETECTED);
    }

    if (session.expiresAt < new Date()) {
      await this.authRepository.revokeSession(session.id);
      throw new UnauthorizedError('Refresh token expired', ERROR_CODES.TOKEN_EXPIRED);
    }

    const next = await withTransaction(this.prisma, async () => {
      await this.authRepository.revokeSession(session.id);
      return this.issueSession(session.user, session.deviceName ?? undefined, session.familyId);
    });

    return next.tokens;
  }

  async logout(refreshToken?: string): Promise<void> {
    if (!refreshToken) return;
    const session = await this.authRepository.findSessionByHash(hashRefreshToken(refreshToken));
    if (session && !session.revokedAt) {
      await this.authRepository.revokeSession(session.id);
    }
  }

  async logoutAll(userId: string): Promise<void> {
    await this.authRepository.revokeAllUserSessions(userId);
  }

  async forgotPassword(email: string): Promise<void> {
    const user = await this.authRepository.findUserByEmail(email);
    if (user?.email) {
      await this.mailService.sendMail({
        to: user.email,
        subject: 'Password Reset',
        text: 'Use this reset flow in your client to choose a new password.',
      });
    }
  }
}
