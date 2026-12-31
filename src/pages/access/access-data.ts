export interface NamedRef {
  id: string
  name: string
}

export const PERMISSION_KEYS = [
  'supply.stays',
  'supply.transport',
  'supply.activities',
  'supply.options',
  'media.manage',
  'product.manage',
  'destination.read',
  'destination.create',
  'destination.update',
  'destination.archive',
  'destination.verify',
  'destination.publish',
  'destination.category.manage',
  'destination.import.manage',
  'users.view',
  'users.manage',
  'access.departments',
  'access.designations',
  'access.permissions',
] as const
export type PermissionKey = (typeof PERMISSION_KEYS)[number]

export type PermissionTargetType = 'department' | 'designation'

export interface PermissionCatalogItem {
  key: PermissionKey
  label: string
  group: 'tab' | 'action'
  description: string
}

export interface PermissionTargetSettings {
  id: string
  name: string
  permissions: PermissionKey[]
}

export interface PermissionSettings {
  catalog: PermissionCatalogItem[]
  departments: PermissionTargetSettings[]
  designations: PermissionTargetSettings[]
}

export interface PermissionRule {
  targetType: PermissionTargetType
  targetId: string
  permissions: PermissionKey[]
}
