# Data Model Overview

Core Prisma models (`apps/api/prisma/models/`):

- **User (`user.prisma`):** Primary identity (`email`, `passwordHash`, `displayName`, `photoUrl`, `locale`, `role`, `isAnonymous`, `emailVerified`, `googleSub`, `appleSub`, `deletedAt`).
- **Session (`session.prisma`):** Per-device refresh token sessions (`familyId`, `refreshTokenHash`, `deviceName`, `expiresAt`, `revokedAt`).
- **Device (`device.prisma`):** Expo Push notification tokens (`userId`, `pushToken`, `platform`, `appVersion`).
- **File (`file.prisma`):** Presigned upload lifecycle (`key`, `url`, `purpose`, `contentType`, `sizeBytes`, `status: PENDING | CONFIRMED`).
- **Entitlement (`entitlement.prisma`):** RevenueCat subscription status (`isActive`, `plan`, `productId`, `store`, `expiresAt`, `lastEventId`).
- **AuditLog / Outbox / IdempotencyKey:** Observability, transactional event delivery, and POST/webhook idempotency.
