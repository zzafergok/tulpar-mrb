import fs from 'node:fs';
import path from 'node:path';
import { buildApp } from '../src/app.js';

async function main() {
  const { app, container } = await buildApp();
  await app.ready();
  const spec = app.swagger();
  const outPath = path.resolve(process.cwd(), 'openapi.json');
  fs.writeFileSync(outPath, JSON.stringify(spec, null, 2), 'utf8');
  await app.close();
  await container.cradle.prisma.$disconnect();
  console.info(`Exported OpenAPI specification to ${outPath}`);
}

void main();
