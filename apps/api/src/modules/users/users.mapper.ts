import type { UserDto } from '@tulpar/contracts';

export interface EntitlementRecord {
  isActive: boolean;
  plan: string;
  productId: string | null;
  expiresAt: Date | null;
}

export interface UserWithEntitlement {
  id: string;
  email: string | null;
  displayName: string | null;
  photoUrl: string | null;
  locale: string;
  role: string;
  isAnonymous: boolean;
  emailVerified: boolean;
  passwordHash?: string | null;
  googleSub?: string | null;
  appleSub?: string | null;
  createdAt: Date;
  updatedAt: Date;
  entitlement: EntitlementRecord | null;
}

export function toUserDto(user: UserWithEntitlement): UserDto {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    photoUrl: user.photoUrl,
    locale: user.locale === 'en' ? 'en' : 'tr',
    role: user.role === 'admin' ? 'admin' : 'user',
    isAnonymous: user.isAnonymous,
    emailVerified: user.emailVerified,
    entitlement: user.entitlement
      ? {
          isActive: user.entitlement.isActive,
          plan: user.entitlement.plan === 'pro' ? 'pro' : 'free',
          productId: user.entitlement.productId,
          expiresAt: user.entitlement.expiresAt ? user.entitlement.expiresAt.toISOString() : null,
        }
      : {
          isActive: false,
          plan: 'free',
          productId: null,
          expiresAt: null,
        },
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}
