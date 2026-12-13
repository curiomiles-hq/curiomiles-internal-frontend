import type {
  TripDayKind,
  TripDepartureMode,
  TripItineraryDay,
  TripItineraryMode,
  TripLifecycle,
  TripOperatedBy,
  TripType,
  TripVisibility,
} from '../api/types'

export const TRIP_OPERATED_BY_LABELS: Record<TripOperatedBy, string> = {
  in_house: 'InHouse',
  partner: 'Partner',
}

export const TRIP_VISIBILITY_LABELS: Record<TripVisibility, string> = {
  public: 'Public',
  internal: 'Internal',
}

export const TRIP_LIFECYCLE_LABELS: Record<TripLifecycle, string> = {
  draft: 'Draft',
  in_review: 'In Review',
  published: 'Publish',
}

export const TRIP_TYPE_LABELS: Record<TripType, string> = {
  community: 'Community Trip',
  customised: 'Customised',
}

export const TRIP_DEPARTURE_MODE_LABELS: Record<TripDepartureMode, string> = {
  fixed_dates: 'Fixed dates',
  on_request: 'On Request',
}

export const TRIP_ITINERARY_MODE_OPTIONS: Array<{
  value: TripItineraryMode
  label: string
  description: string
  sequence: string
}> = [
  {
    value: 'starts_on_day_1',
    label: 'Starts on Day 1',
    description: 'The itinerary begins with Day 1 and ends with the final regular day.',
    sequence: 'Day 1 → Day N',
  },
  {
    value: 'starts_with_overnight_journey',
    label: 'Starts with overnight journey',
    description: 'Adds a Start Day before Day 1 for the overnight departure.',
    sequence: 'Start Day → Day 1 → Day N',
  },
  {
    value: 'ends_with_overnight_journey',
    label: 'Ends with overnight journey',
    description: 'Adds an End Day after the final regular day for the overnight return.',
    sequence: 'Day 1 → Day N → End Day',
  },
]

export function tripDayLabel(day: Pick<TripItineraryDay, 'kind' | 'dayNumber'>): string {
  if (day.kind === 'start') {
    return 'Start Day'
  }
  if (day.kind === 'end') {
    return 'End Day'
  }
  return `Day ${day.dayNumber ?? 1}`
}

export function slugifyTripTitle(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function buildItineraryDays(
  mode: TripItineraryMode,
  durationDays: number,
  previous: TripItineraryDay[],
): TripItineraryDay[] {
  const specs: Array<{ kind: TripDayKind; dayNumber: number | null; label: string }> = []
  if (mode === 'starts_with_overnight_journey') {
    specs.push({ kind: 'start', dayNumber: null, label: 'Start Day' })
  }
  for (let dayNumber = 1; dayNumber <= durationDays; dayNumber += 1) {
    specs.push({ kind: 'day', dayNumber, label: `Day ${dayNumber}` })
  }
  if (mode === 'ends_with_overnight_journey') {
    specs.push({ kind: 'end', dayNumber: null, label: 'End Day' })
  }

  return specs.map((spec) => {
    const existing = previous.find(
      (day) => day.kind === spec.kind && day.dayNumber === spec.dayNumber,
    )
    return (
      existing ?? {
        id: crypto.randomUUID(),
        ...spec,
        title: '',
        overnightIn: '',
        description: '',
      }
    )
  })
}
