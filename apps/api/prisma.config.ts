import 'dotenv/config';
import { defineConfig } from 'prisma/config';

const provider = process.env.DB_PROVIDER ?? 'postgresql';
const databaseUrl =
  process.env.DATABASE_URL ??
  (provider === 'sqlite'
    ? 'file:./dev.sqlite'
    : 'postgresql://tulpar:tulpar@127.0.0.1:5432/tulpar_mrb?schema=public');

export default defineConfig({
  schema: `prisma/generated/${provider}/schema.prisma`,
  migrations: {
    path: `prisma/migrations/${provider}`,
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    url: databaseUrl,
  },
});
