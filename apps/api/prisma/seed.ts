import { hashPassword } from '../src/core/auth/password.js';
import { createPrismaClient } from '../src/core/database/prisma.js';

async function main() {
  const prisma = await createPrismaClient();
  const passwordHash = await hashPassword('Password123!');

  await prisma.user.upsert({
    where: { email: 'demo@tulpar.dev' },
    create: {
      email: 'demo@tulpar.dev',
      passwordHash,
      displayName: 'Zafer Demo',
      role: 'user',
      emailVerified: true,
      entitlement: {
        create: { isActive: false, plan: 'free' },
      },
    },
    update: {},
  });

  await prisma.user.upsert({
    where: { email: 'admin@tulpar.dev' },
    create: {
      email: 'admin@tulpar.dev',
      passwordHash,
      displayName: 'Tulpar Admin',
      role: 'admin',
      emailVerified: true,
      entitlement: {
        create: { isActive: true, plan: 'pro', productId: 'pro_monthly', store: 'APP_STORE' },
      },
    },
    update: {},
  });

  await prisma.$disconnect();
  console.info('Seeded demo@tulpar.dev and admin@tulpar.dev');
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
