import { describe, expect, it } from 'vitest';
import { lintModelSource, transformForProvider } from '../../scripts/build-schema.js';

describe('Prisma schema portability linter', () => {
  it('rejects native enum, Json, scalar arrays, autoincrement and non-uuid7 ids', () => {
    const badSchema = `
      enum Role { ADMIN USER }
      model Bad {
        id Int @id @default(autoincrement())
        meta Json
        tags String[]
      }
    `;
    const errors = lintModelSource('bad.prisma', badSchema);
    expect(errors.length).toBeGreaterThanOrEqual(5);
  });

  it('transforms ids and removes referential actions for mongodb', () => {
    const portable = `
      model Item {
        id String @id @default(uuid(7)) /// @mongo-map _id
        user User @relation(fields: [userId], references: [id], onDelete: Cascade)
      }
    `;
    const mongo = transformForProvider(portable, 'mongodb');
    expect(mongo).toContain('@map("_id")');
    expect(mongo).not.toContain('onDelete: Cascade');
  });
});
