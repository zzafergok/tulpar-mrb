import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const provider = process.argv[2];
const allowed = ['postgresql', 'mysql', 'sqlite', 'sqlserver', 'mongodb'];

if (!provider || !allowed.includes(provider)) {
  console.error(`Usage: pnpm db:use <${allowed.join('|')}>`);
  process.exit(1);
}

const defaultUrls: Record<string, string> = {
  postgresql: 'postgresql://tulpar:tulpar@127.0.0.1:5432/tulpar_mrb?schema=public',
  mysql: 'mysql://tulpar:tulpar@127.0.0.1:3306/tulpar_mrb',
  sqlite: 'file:./dev.sqlite',
  sqlserver:
    'sqlserver://127.0.0.1:1433;database=tulpar_mrb;user=sa;password=Tulpar!StrongPassword123;encrypt=true;trustServerCertificate=true',
  mongodb: 'mongodb://127.0.0.1:27017/tulpar_mrb?replicaSet=rs0',
};

const envPath = path.resolve(process.cwd(), '.env');
let envContent = fs.existsSync(envPath)
  ? fs.readFileSync(envPath, 'utf8')
  : fs.readFileSync(path.resolve(process.cwd(), '.env.example'), 'utf8');

envContent = envContent.replace(/^DB_PROVIDER=.*$/m, `DB_PROVIDER=${provider}`);
envContent = envContent.replace(/^DATABASE_URL=.*$/m, `DATABASE_URL=${defaultUrls[provider]}`);
fs.writeFileSync(envPath, envContent, 'utf8');

execSync(`pnpm --filter @tulpar/api db:schema ${provider}`, { stdio: 'inherit' });
console.info(`Switched DB_PROVIDER to '${provider}' in .env and rebuilt schema.`);
