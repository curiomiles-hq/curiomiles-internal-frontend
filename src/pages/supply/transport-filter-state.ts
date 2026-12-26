export interface TransportFilterState {
  query: string
  kindId: string
  drivenById: string
}

export const INITIAL_TRANSPORT_FILTERS: TransportFilterState = {
  query: '',
  kindId: 'all',
  drivenById: 'all',
}

export function countActiveTransportFilters(filters: TransportFilterState): number {
  let count = 0
  if (filters.query.trim()) count += 1
  if (filters.kindId !== 'all') count += 1
  if (filters.drivenById !== 'all') count += 1
  return count
}
