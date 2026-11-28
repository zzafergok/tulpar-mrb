# Deployment, Release & Incident Runbook

## API & Worker Deployment

1. Run `pnpm --filter @tulpar/contracts build && pnpm --filter @tulpar/api db:generate`.
2. Run database migrations cleanly as a separate pre-deploy step (never on app boot):
   `pnpm --filter @tulpar/api db:migrate:deploy`
3. Build and deploy containers (`infra/docker/api.Dockerfile` & `infra/docker/worker.Dockerfile`).
4. Verify `/health/live` and `/health/ready` return HTTP `200`.

## Mobile Release (Store vs OTA)

- Native config, permission, or SDK changes → **EAS Build** (`pnpm build:mobile:prod`).
- JS/TS/UI/translation updates with matching native fingerprint → **EAS Update** (`pnpm update:staging` / `pnpm update:prod`).
- Force outdated binaries to upgrade via `MIN_SUPPORTED_VERSION_IOS` / `MIN_SUPPORTED_VERSION_ANDROID` on the API.
