import fs from 'node:fs';
import path from 'node:path';

const rawName = process.argv[2]?.trim();
if (!rawName || !/^[a-z][a-z0-9-]*$/.test(rawName)) {
  console.error('Usage: pnpm module:create <kebab-case-name>');
  process.exit(1);
}

const name = rawName;
const camel = name.replace(/-([a-z])/g, (_, ch: string) => ch.toUpperCase());
const pascal = camel.charAt(0).toUpperCase() + camel.slice(1);

const apiRoot = path.resolve(import.meta.dirname, '..');
const repoRoot = path.resolve(apiRoot, '../..');
const modDir = path.join(apiRoot, 'src/modules', name);
const unitTestDir = path.join(apiRoot, 'test/unit');

if (fs.existsSync(modDir)) {
  console.error(`Module '${name}' already exists at ${modDir}`);
  process.exit(1);
}

fs.mkdirSync(modDir, { recursive: true });
fs.mkdirSync(unitTestDir, { recursive: true });

fs.writeFileSync(
  path.join(modDir, `${name}.repository.ts`),
  `export interface ${pascal}Record {
  id: string;
  userId: string;
  title: string;
}

export class ${pascal}Repository {
  async listByOwner(_userId: string): Promise<${pascal}Record[]> {
    return [];
  }
}
`,
);

fs.writeFileSync(
  path.join(modDir, `${name}.service.ts`),
  `import type { ${pascal}Repository } from './${name}.repository.js';

export class ${pascal}Service {
  constructor(private readonly repository: ${pascal}Repository) {}

  async list(userId: string) {
    return this.repository.listByOwner(userId);
  }
}
`,
);

fs.writeFileSync(
  path.join(modDir, `${name}.routes.ts`),
  `import type { FastifyInstance } from 'fastify';
import { requireAuth } from '../../core/auth/guards.js';
import { ok } from '../../core/http/response.js';
import type { ${pascal}Service } from './${name}.service.js';

export async function register${pascal}Routes(app: FastifyInstance, service: ${pascal}Service) {
  app.get('/api/v1/${name}', { preHandler: [requireAuth] }, async (req) =>
    ok(await service.list(req.user!.sub)),
  );
}
`,
);

fs.writeFileSync(
  path.join(modDir, 'index.ts'),
  `export { ${pascal}Repository } from './${name}.repository.js';
export { register${pascal}Routes } from './${name}.routes.js';
export { ${pascal}Service } from './${name}.service.js';
`,
);

fs.writeFileSync(
  path.join(repoRoot, 'packages/contracts/src', `${name}.contract.ts`),
  `import { z } from 'zod';
import { envelope } from './common/index.js';

export const ${pascal}Schema = z.object({
  id: z.string(),
  userId: z.string(),
  title: z.string().min(1).max(120),
});

export const ${camel}Contract = {
  list: {
    method: 'GET',
    path: '/api/v1/${name}',
    response: envelope(z.array(${pascal}Schema)),
  },
} as const;
`,
);

fs.writeFileSync(
  path.join(apiRoot, 'prisma/models', `${name}.prisma`),
  `model ${pascal} {
  id        String    @id @default(uuid(7)) /// @mongo-map _id
  userId    String
  title     String
  createdAt DateTime  @default(now())
  updatedAt DateTime  @updatedAt
  deletedAt DateTime?

  @@index([userId])
}
`,
);

fs.writeFileSync(
  path.join(unitTestDir, `${name}.service.test.ts`),
  `import { describe, expect, it, vi } from 'vitest';
import { ${pascal}Service } from '../../src/modules/${name}/${name}.service.js';

describe('${pascal}Service', () => {
  it('lists owner items', async () => {
    const repo = { listByOwner: vi.fn().mockResolvedValue([{ id: '1', userId: 'u1', title: 'Item' }]) };
    const service = new ${pascal}Service(repo as never);
    const rows = await service.list('u1');
    expect(rows).toHaveLength(1);
    expect(repo.listByOwner).toHaveBeenCalledWith('u1');
  });
});
`,
);

console.info(`Scaffolded API module '${name}', contract, Prisma model and test in test/unit.`);
