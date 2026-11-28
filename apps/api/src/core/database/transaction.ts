import { AsyncLocalStorage } from 'node:async_hooks';
import type { ExtendedPrismaClient } from './prisma.js';

type TransactionClient = Parameters<Parameters<ExtendedPrismaClient['$transaction']>[0]>[0];

const txStorage = new AsyncLocalStorage<TransactionClient>();

export function getDbClient(
  prisma: ExtendedPrismaClient,
): ExtendedPrismaClient | TransactionClient {
  return txStorage.getStore() ?? prisma;
}

export async function withTransaction<T>(
  prisma: ExtendedPrismaClient,
  fn: (tx: TransactionClient) => Promise<T>,
): Promise<T> {
  return prisma.$transaction(async (tx) => txStorage.run(tx, () => fn(tx)));
}
