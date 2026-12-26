import type { RoomOption } from './stay-data'

export interface StayFilterState {
  query: string
  destination: string
  type: string
  category: string
  starRating: string
  status: string
  roomOptions: RoomOption[]
  amenities: string[]
}

export const INITIAL_STAY_FILTERS: StayFilterState = {
  query: '',
  destination: 'all',
  type: 'all',
  category: 'all',
  starRating: 'all',
  status: 'all',
  roomOptions: [],
  amenities: [],
}

export function countActiveStayFilters(filters: StayFilterState): number {
  let count = 0
  if (filters.query.trim()) count += 1
  if (filters.destination !== 'all') count += 1
  if (filters.type !== 'all') count += 1
  if (filters.category !== 'all') count += 1
  if (filters.starRating !== 'all') count += 1
  if (filters.status !== 'all') count += 1
  if (filters.roomOptions.length > 0) count += 1
  if (filters.amenities.length > 0) count += 1
  return count
}
