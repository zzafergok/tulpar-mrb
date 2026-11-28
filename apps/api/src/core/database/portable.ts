import { config } from '../../config/index.js';

export function containsFilter(value: string): { contains: string; mode?: 'insensitive' } {
  if (config.db.provider === 'postgresql' || config.db.provider === 'mongodb') {
    return { contains: value, mode: 'insensitive' };
  }
  return { contains: value };
}
