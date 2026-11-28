import { Prisma } from '../../../generated/prisma/client.js';

const SOFT_DELETE_MODELS = new Set(['User']);

export const softDeleteExtension = Prisma.defineExtension({
  name: 'softDelete',
  query: {
    $allModels: {
      async findFirst({ model, args, query }) {
        if (SOFT_DELETE_MODELS.has(model)) {
          args.where = { deletedAt: null, ...args.where };
        }
        return query(args);
      },
      async findMany({ model, args, query }) {
        if (SOFT_DELETE_MODELS.has(model)) {
          args.where = { deletedAt: null, ...args.where };
        }
        return query(args);
      },
    },
  },
});
