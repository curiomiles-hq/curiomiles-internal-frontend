export interface TransportFilterState {
  query: string
  kind: string
  drivenBy: string
}

export const INITIAL_TRANSPORT_FILTERS: TransportFilterState = {
  query: '',
  kind: 'all',
  drivenBy: 'all',
}

export function countActiveTransportFilters(filters: TransportFilterState): number {
  let count = 0
  if (filters.query.trim()) count += 1
  if (filters.kind !== 'all') count += 1
  if (filters.drivenBy !== 'all') count += 1
  return count
}
