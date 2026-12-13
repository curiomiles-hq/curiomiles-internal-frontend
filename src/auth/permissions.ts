export const PERMISSIONS = {
  USERS_READ: 'internal.users.read',
  USERS_MANAGE: 'internal.users.manage',
  DEPARTMENTS_READ: 'internal.departments.read',
  DEPARTMENTS_MANAGE: 'internal.departments.manage',
  DESIGNATIONS_READ: 'internal.designations.read',
  DESIGNATIONS_MANAGE: 'internal.designations.manage',
  ROLES_READ: 'internal.roles.read',
  ROLES_MANAGE: 'internal.roles.manage',
  GROUPS_READ: 'internal.groups.read',
  GROUPS_MANAGE: 'internal.groups.manage',
  CRM_READ: 'internal.crm.read',
  CRM_MANAGE: 'internal.crm.manage',
  TRIPS_READ: 'internal.trips.read',
  TRIPS_MANAGE: 'internal.trips.manage',
  SERVICES_READ: 'internal.services.read',
  SERVICES_MANAGE: 'internal.services.manage',
} as const

export type PermissionCode = (typeof PERMISSIONS)[keyof typeof PERMISSIONS]

export function hasPermission(granted: readonly string[], required: string): boolean {
  return granted.includes('*') || granted.includes(required)
}
