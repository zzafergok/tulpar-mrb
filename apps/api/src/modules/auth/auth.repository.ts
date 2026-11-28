import type { ExtendedPrismaClient } from '../../core/database/prisma.js';
import { getDbClient } from '../../core/database/transaction.js';
import type { UserWithEntitlement } from '../users/index.js';

export class AuthRepository {
  constructor(private readonly prisma: ExtendedPrismaClient) {}

  async findUserByEmail(email: string): Promise<UserWithEntitlement | null> {
    const db = getDbClient(this.prisma);
    return db.user.findFirst({
      where: { email, deletedAt: null },
      include: { entitlement: true },
    });
  }

  async findUserBySocialSub(params: {
    provider: 'google' | 'apple';
    sub: string;
    email: string | null;
  }): Promise<UserWithEntitlement | null> {
    const db = getDbClient(this.prisma);
    return db.user.findFirst({
      where: {
        deletedAt: null,
        OR: [
          params.provider === 'google' ? { googleSub: params.sub } : { appleSub: params.sub },
          ...(params.email ? [{ email: params.email }] : []),
        ],
      },
      include: { entitlement: true },
    });
  }

  async createUser(data: {
    email?: string | null;
    passwordHash?: string | null;
    displayName?: string | null;
    isAnonymous?: boolean;
    emailVerified?: boolean;
    googleSub?: string | null;
    appleSub?: string | null;
  }): Promise<UserWithEntitlement> {
    const db = getDbClient(this.prisma);
    return db.user.create({
      data: {
        email: data.email ?? null,
        passwordHash: data.passwordHash ?? null,
        displayName: data.displayName ?? null,
        isAnonymous: data.isAnonymous ?? false,
        emailVerified: data.emailVerified ?? false,
        googleSub: data.googleSub ?? null,
        appleSub: data.appleSub ?? null,
        entitlement: {
          create: {
            isActive: false,
            plan: 'free',
          },
        },
      },
      include: { entitlement: true },
    });
  }

  async updateUserSocialOrEmail(
    userId: string,
    data: {
      email?: string | null;
      passwordHash?: string | null;
      displayName?: string | null;
      isAnonymous?: boolean;
      emailVerified?: boolean;
      googleSub?: string;
      appleSub?: string;
    },
  ): Promise<UserWithEntitlement> {
    const db = getDbClient(this.prisma);
    return db.user.update({
      where: { id: userId },
      data,
      include: { entitlement: true },
    });
  }

  async createSession(data: {
    userId: string;
    familyId: string;
    refreshTokenHash: string;
    deviceName?: string;
    expiresAt: Date;
  }) {
    const db = getDbClient(this.prisma);
    return db.session.create({ data });
  }

  async findSessionByHash(refreshTokenHash: string) {
    const db = getDbClient(this.prisma);
    return db.session.findUnique({
      where: { refreshTokenHash },
      include: { user: { include: { entitlement: true } } },
    });
  }

  async revokeSession(sessionId: string) {
    const db = getDbClient(this.prisma);
    return db.session.update({
      where: { id: sessionId },
      data: { revokedAt: new Date() },
    });
  }

  async revokeFamily(familyId: string) {
    const db = getDbClient(this.prisma);
    return db.session.updateMany({
      where: { familyId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async revokeAllUserSessions(userId: string) {
    const db = getDbClient(this.prisma);
    return db.session.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
}
