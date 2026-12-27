export interface UserFilterState {
  query: string
  department: string
  designation: string
}

export const INITIAL_USER_FILTERS: UserFilterState = {
  query: '',
  department: 'all',
  designation: 'all',
}

export function countActiveUserFilters(filters: UserFilterState): number {
  let count = 0
  if (filters.query.trim()) count += 1
  if (filters.department !== 'all') count += 1
  if (filters.designation !== 'all') count += 1
  return count
}
