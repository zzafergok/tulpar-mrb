# ADR 0002: Prisma 7 Multi-Database Portability Strategy

- **Status:** Accepted
- **Date:** 2026-11-28

## Context

Prisma schemas statically declare `provider` inside `datasource db` and cannot interpolate environment variables directly. Different teams may deploy against PostgreSQL (recommended default), MySQL/MariaDB, SQLite, SQL Server, or MongoDB.

## Decision

- Maintain provider-neutral models in `apps/api/prisma/models/*.prisma` and provider datasource headers in `apps/api/prisma/providers/<provider>.prisma`.
- Use `apps/api/scripts/build-schema.ts` to lint portability rules (UUIDv7 string IDs, no native enums, no `Json`, no scalar arrays, no `autoincrement()`) and emit `apps/api/prisma/generated/<provider>/schema.prisma`.
- Configure `apps/api/prisma.config.ts` to route both `schema` and `migrations/<provider>` based on `DB_PROVIDER`.
- Instantiate `PrismaClient` in `src/core/database/prisma.ts` using Prisma 7 driver adapters (`@prisma/adapter-pg`, `@prisma/adapter-mariadb`, `@prisma/adapter-better-sqlite3`, `@prisma/adapter-mssql`).
- **MongoDB Caveat:** Prisma 7 focuses on relational driver adapters; MongoDB is retained as a standalone schema-generation profile (`prisma/providers/mongodb.prisma` with `@map("_id")` and `db push` / replica set compose override) and may require pinning to the latest Prisma version supporting MongoDB if deployed in production. PostgreSQL remains the recommended default for production.
