# ADR 0001: Monorepo, Single-Source Contracts & Test Consolidation

- **Status:** Accepted
- **Date:** 2026-11-28

## Context

To replace Firebase while keeping the exact same mobile architecture as `tulpar-mrf`, both client and server must agree on request/response payloads, validation rules, error codes, and WebSocket events without duplicating DTOs.

## Decision

- Organize the repository with `pnpm` workspaces and Turborepo (`apps/api`, `apps/mobile`, `packages/contracts`, `packages/api-client`, `packages/tsconfig`, `packages/eslint-config`).
- Place all Zod endpoint contracts and realtime event schemas in `@tulpar/contracts` and generate a typed caller (`@tulpar/api-client`) consumed only by `apps/mobile/src/features/*/api/*.api.ts` and `apps/mobile/src/core/`.
- Enforce layering and import boundaries via ESLint flat config.
- Store all automated tests under `test/` directories (`apps/api/test/`, `apps/mobile/test/`, `packages/*/test/`), keeping `src/` clean of test files.
