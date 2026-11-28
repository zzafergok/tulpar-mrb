import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { BuildAppResult } from '../../src/app.js';

describe('API integration suite (SQLite + Prisma + Fastify)', () => {
  const apiRoot = path.resolve(import.meta.dirname, '../..');
  const dbFile = path.join(apiRoot, 'test-int.sqlite');
  let built: BuildAppResult | undefined;

  beforeAll(async () => {
    process.env.DB_PROVIDER = 'sqlite';
    process.env.DATABASE_URL = `file:${dbFile}`;
    if (fs.existsSync(dbFile)) fs.unlinkSync(dbFile);

    const execEnv = { ...process.env, DB_PROVIDER: 'sqlite', DATABASE_URL: `file:${dbFile}` };
    execSync('pnpm db:generate', { cwd: apiRoot, env: execEnv, stdio: 'pipe' });
    const ddl = execSync(
      'npx prisma migrate diff --from-empty --to-schema prisma/generated/sqlite/schema.prisma --script',
      { cwd: apiRoot, env: execEnv, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    );

    const sqliteDb = new Database(dbFile);
    sqliteDb.exec(ddl);
    sqliteDb.close();

    const { buildApp } = await import('../../src/app.js');
    built = await buildApp({ enableSwagger: false });
    await built.app.ready();
  });

  afterAll(async () => {
    await built?.app.close();
    await built?.container.cradle.prisma.$disconnect();
    if (fs.existsSync(dbFile)) fs.unlinkSync(dbFile);
    execSync('pnpm db:generate', {
      cwd: apiRoot,
      env: { ...process.env, DB_PROVIDER: 'postgresql' },
      stdio: 'pipe',
    });
  });

  it('registers, authenticates, rotates refresh tokens, enforces ownership and soft delete', async () => {
    expect(built).toBeDefined();
    const app = built!.app;

    const reg = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        email: 'int-user@tulpar.dev',
        password: 'Password123!',
        displayName: 'Integration User',
      },
    });
    expect(reg.statusCode).toBe(201);
    const regJson = reg.json() as {
      data: { user: { id: string }; tokens: { accessToken: string; refreshToken: string } };
    };
    const { accessToken, refreshToken } = regJson.data.tokens;
    const userId = regJson.data.user.id;

    const me = await app.inject({
      method: 'GET',
      url: '/api/v1/users/me',
      headers: { authorization: `Bearer ${accessToken}` },
    });
    expect(me.statusCode).toBe(200);
    expect((me.json() as { data: { id: string } }).data.id).toBe(userId);

    const updated = await app.inject({
      method: 'PATCH',
      url: '/api/v1/users/me',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: { displayName: 'Renamed User', locale: 'en' },
    });
    expect(updated.statusCode).toBe(200);
    expect((updated.json() as { data: { displayName: string } }).data.displayName).toBe(
      'Renamed User',
    );

    // Ownership isolation across users (Files)
    const uploadReq = await app.inject({
      method: 'POST',
      url: '/api/v1/files/presign',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: {
        purpose: 'avatar',
        contentType: 'image/png',
        sizeBytes: 1024,
        fileName: 'avatar.png',
      },
    });
    expect(uploadReq.statusCode).toBe(200);
    const fileId = (uploadReq.json() as { data: { fileId: string } }).data.fileId;

    const otherReg = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        email: 'other-user@tulpar.dev',
        password: 'Password123!',
        displayName: 'Other User',
      },
    });
    expect(otherReg.statusCode).toBe(201);
    const otherToken = (otherReg.json() as { data: { tokens: { accessToken: string } } }).data
      .tokens.accessToken;

    const stolenConfirm = await app.inject({
      method: 'POST',
      url: `/api/v1/files/${fileId}/confirm`,
      headers: { authorization: `Bearer ${otherToken}` },
    });
    expect(stolenConfirm.statusCode).toBe(404);

    const ownerConfirm = await app.inject({
      method: 'POST',
      url: `/api/v1/files/${fileId}/confirm`,
      headers: { authorization: `Bearer ${accessToken}` },
    });
    expect(ownerConfirm.statusCode).toBe(200);

    // Refresh token rotation + reuse detection
    const refreshed = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/refresh',
      payload: { refreshToken },
    });
    expect(refreshed.statusCode).toBe(200);

    const reused = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/refresh',
      payload: { refreshToken },
    });
    expect(reused.statusCode).toBe(401);

    // RevenueCat webhook updates entitlement
    const webhook = await app.inject({
      method: 'POST',
      url: '/api/v1/webhooks/revenuecat',
      headers: { authorization: 'Bearer dev_revenuecat_webhook_secret' },
      payload: {
        event: {
          id: 'evt-int-1',
          type: 'INITIAL_PURCHASE',
          app_user_id: userId,
          product_id: 'pro_monthly',
          store: 'APP_STORE',
        },
      },
    });
    expect(webhook.statusCode).toBe(200);

    const meAfterWebhook = await app.inject({
      method: 'GET',
      url: '/api/v1/users/me',
      headers: { authorization: `Bearer ${accessToken}` },
    });
    expect(
      (meAfterWebhook.json() as { data: { entitlement: { plan: string } } }).data.entitlement.plan,
    ).toBe('pro');

    // Account deletion revokes access
    const del = await app.inject({
      method: 'DELETE',
      url: '/api/v1/users/me',
      headers: { authorization: `Bearer ${accessToken}` },
    });
    expect(del.statusCode).toBe(200);

    const meAfterDelete = await app.inject({
      method: 'GET',
      url: '/api/v1/users/me',
      headers: { authorization: `Bearer ${accessToken}` },
    });
    expect(meAfterDelete.statusCode).toBe(404);
  });
});
