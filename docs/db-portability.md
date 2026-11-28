# Database Portability Rules

All Prisma models in `apps/api/prisma/models/*.prisma` are checked by `apps/api/scripts/build-schema.ts` before generation:

| Rule                           | Reason                                                          | Portable Alternative                                                              |
| ------------------------------ | --------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `String @id @default(uuid(7))` | Auto-increment and `ObjectId` differ across SQL & NoSQL engines | UUIDv7 (`@default(uuid(7))`) + `/// @mongo-map _id`                               |
| No native `enum`               | SQLite and SQL Server differ on native enum storage/alterations | `String` column + Zod enum in `@tulpar/contracts`                                 |
| No `Json` fields               | SQL Server does not support Prisma `Json` identically           | `String` serialized + parsed via Zod                                              |
| No scalar lists (`String[]`)   | Supported only in Postgres/CockroachDB/MongoDB                  | Separate child table with foreign key                                             |
| No `Decimal` for money         | Rounding/driver serialization differences                       | Integer minor units (`Int`, e.g. kuruş/cents)                                     |
| Case-insensitive filters       | `mode: 'insensitive'` only works in Postgres/MongoDB            | Use `containsFilter()` in `src/core/database/portable.ts`                         |
| Dates                          | Timezone mismatches across drivers                              | Always store UTC `DateTime`                                                       |
| Raw SQL                        | Vendor syntax diverges                                          | Allowed only inside `src/core/database/portable.ts` (and health check `SELECT 1`) |
