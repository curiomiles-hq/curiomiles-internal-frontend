export interface UserFilterState {
  query: string
  departmentId: string
  designationId: string
}

export const INITIAL_USER_FILTERS: UserFilterState = {
  query: '',
  departmentId: 'all',
  designationId: 'all',
}

export function countActiveUserFilters(filters: UserFilterState): number {
  let count = 0
  if (filters.query.trim()) count += 1
  if (filters.departmentId !== 'all') count += 1
  if (filters.designationId !== 'all') count += 1
  return count
}
