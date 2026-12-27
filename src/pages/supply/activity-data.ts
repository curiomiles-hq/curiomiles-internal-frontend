import type { SupplyOptionRef } from './supply-option-data'

export type { SupplyOptionRef }

export const ACTIVITY_DURATION_OPTIONS = [
  { value: 480, label: 'Full Day (8 Hrs)' },
  { value: 240, label: 'Half Day (4 Hrs)' },
] as const

export function activityDurationLabel(minutes: number): string {
  if (minutes === 480) return 'Full Day (8 Hrs)'
  if (minutes === 240) return 'Half Day (4 Hrs)'
  return `${minutes} min`
}

export interface Activity {
  id: string
  name: string
  destinationId: string | null
  destination: string
  category: SupplyOptionRef
  startLocationId: string | null
  startLocation: string
  endLocationId: string | null
  endLocation: string
  durationMinutes: number
  description: string
  photos: string[]
}
