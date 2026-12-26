export interface ActivityFilterState {
  query: string
  destination: string
  categoryId: string
  duration: string
}

export const INITIAL_ACTIVITY_FILTERS: ActivityFilterState = {
  query: '',
  destination: 'all',
  categoryId: 'all',
  duration: 'all',
}

export function countActiveActivityFilters(filters: ActivityFilterState): number {
  let count = 0
  if (filters.query.trim()) count += 1
  if (filters.destination !== 'all') count += 1
  if (filters.categoryId !== 'all') count += 1
  if (filters.duration !== 'all') count += 1
  return count
}
