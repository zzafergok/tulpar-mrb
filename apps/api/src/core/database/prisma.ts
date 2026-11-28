import { config } from '../../config/index.js';
import { PrismaClient } from '../../generated/prisma/client.js';
import { paginationExtension } from './extensions/pagination.js';
import { softDeleteExtension } from './extensions/soft-delete.js';

async function createDriverAdapter() {
  switch (config.db.provider) {
    case 'postgresql': {
      const { PrismaPg } = await import('@prisma/adapter-pg');
      return new PrismaPg({ connectionString: config.db.url });
    }
    case 'mysql': {
      const { PrismaMariaDb } = await import('@prisma/adapter-mariadb');
      return new PrismaMariaDb(config.db.url);
    }
    case 'sqlite': {
      const { PrismaBetterSqlite3 } = await import('@prisma/adapter-better-sqlite3');
      return new PrismaBetterSqlite3({ url: config.db.url });
    }
    case 'sqlserver': {
      const { PrismaMssql } = await import('@prisma/adapter-mssql');
      return new PrismaMssql(config.db.url);
    }
    default:
      return undefined;
  }
}

export async function createPrismaClient() {
  const adapter = await createDriverAdapter();
  const base = new PrismaClient(adapter ? { adapter } : ({} as never));
  return base.$extends(softDeleteExtension).$extends(paginationExtension);
}

export type ExtendedPrismaClient = Awaited<ReturnType<typeof createPrismaClient>>;
