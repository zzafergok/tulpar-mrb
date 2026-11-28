import type { UserRole } from '@tulpar/contracts';

export type Permission =
  | 'users:read:self'
  | 'users:write:self'
  | 'devices:write:self'
  | 'files:write:self'
  | 'admin:users:read';

const ROLE_PERMISSIONS: Record<UserRole, ReadonlySet<Permission>> = {
  user: new Set<Permission>([
    'users:read:self',
    'users:write:self',
    'devices:write:self',
    'files:write:self',
  ]),
  admin: new Set<Permission>([
    'users:read:self',
    'users:write:self',
    'devices:write:self',
    'files:write:self',
    'admin:users:read',
  ]),
};

export function hasPermission(role: UserRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].has(permission);
}
