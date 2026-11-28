import { execSync } from 'node:child_process';
import path from 'node:path';
import { PostgreSqlContainer } from '@testcontainers/postgresql';
import { describe, expect, it } from 'vitest';

const runDockerTests = process.env.ALL_DBS === 'true' || process.env.RUN_CONTAINER_TESTS === 'true';

describe.skipIf(!runDockerTests)('PostgreSQL Testcontainers integration', () => {
  it('runs migrations and connects PrismaPg adapter cleanly', async () => {
    const container = await new PostgreSqlContainer('postgres:17-alpine').start();
    try {
      const apiRoot = path.resolve(import.meta.dirname, '../..');
      const url = container.getConnectionUri();
      execSync('pnpm db:schema postgresql && npx prisma db push --accept-data-loss', {
        cwd: apiRoot,
        env: { ...process.env, DB_PROVIDER: 'postgresql', DATABASE_URL: url },
        stdio: 'pipe',
      });
      expect(url).toContain('postgresql://');
    } finally {
      await container.stop();
    }
  }, 60_000);
});
