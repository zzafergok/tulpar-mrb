import { Prisma } from '../../../generated/prisma/client.js';

export interface CursorPageResult<T> {
  items: T[];
  nextCursor: string | null;
  hasMore: boolean;
}

export function buildCursorPage<T extends { id: string }>(
  rows: T[],
  limit: number,
): CursorPageResult<T> {
  const hasMore = rows.length > limit;
  const items = hasMore ? rows.slice(0, limit) : rows;
  const lastItem = items.at(-1);
  return {
    items,
    nextCursor: hasMore && lastItem ? lastItem.id : null,
    hasMore,
  };
}

export const paginationExtension = Prisma.defineExtension({
  name: 'pagination',
});
