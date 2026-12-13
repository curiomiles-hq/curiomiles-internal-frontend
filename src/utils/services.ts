import type {
  ActivityCategory,
  ActivityDifficulty,
  ServiceInventory,
  ServiceInventoryType,
  ServiceRateUnit,
  StayMeal,
  StayPropertyType,
  TransportMode,
  VehicleType,
} from '../api/types'

export const SERVICE_INVENTORY_TYPES: ServiceInventoryType[] = [
  'stay',
  'transport',
  'vehicle',
  'activity',
]

export const SERVICE_TYPE_LABELS: Record<ServiceInventoryType, string> = {
  stay: 'Stay',
  transport: 'Transport',
  vehicle: 'Vehicle',
  activity: 'Activity',
}

export const SERVICE_TYPE_PLURALS: Record<ServiceInventoryType, string> = {
  stay: 'Stays',
  transport: 'Transport',
  vehicle: 'Vehicles',
  activity: 'Activities',
}

export const SERVICE_TYPE_DESCRIPTIONS: Record<ServiceInventoryType, string> = {
  stay: 'Hotels, resorts, villas, homestays, and other accommodation.',
  transport: 'Airport transfers, rail, ferries, buses, and private transfers.',
  vehicle: 'Cars, SUVs, vans, coaches, and other fleet inventory.',
  activity: 'Tours, experiences, adventures, culture, food, and wellness.',
}

export const SERVICE_STATUS_LABELS = {
  active: 'Active',
  inactive: 'Inactive',
} as const

export const RATE_UNIT_LABELS: Record<ServiceRateUnit, string> = {
  per_night: 'Per night',
  per_transfer: 'Per transfer',
  per_day: 'Per day',
  per_person: 'Per person',
  per_group: 'Per group',
}

export const STAY_MEAL_LABELS: Record<StayMeal, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Dinner',
}

export const STAY_PROPERTY_TYPE_LABELS: Record<StayPropertyType, string> = {
  hotel: 'Hotel',
  resort: 'Resort',
  villa: 'Villa',
  homestay: 'Homestay',
  apartment: 'Apartment',
  guesthouse: 'Guesthouse',
  other: 'Other',
}

export const TRANSPORT_MODE_LABELS: Record<TransportMode, string> = {
  airport_transfer: 'Airport transfer',
  rail: 'Rail',
  bus: 'Bus',
  ferry: 'Ferry',
  private_transfer: 'Private transfer',
  other: 'Other',
}

export const VEHICLE_TYPE_LABELS: Record<VehicleType, string> = {
  car: 'Car',
  suv: 'SUV',
  van: 'Van',
  coach: 'Coach',
  bus: 'Bus',
  other: 'Other',
}

export const ACTIVITY_CATEGORY_LABELS: Record<ActivityCategory, string> = {
  sightseeing: 'Sightseeing',
  adventure: 'Adventure',
  culture: 'Culture',
  food: 'Food',
  wellness: 'Wellness',
  water: 'Water',
  wildlife: 'Wildlife',
  other: 'Other',
}

export const ACTIVITY_DIFFICULTY_LABELS: Record<ActivityDifficulty, string> = {
  easy: 'Easy',
  moderate: 'Moderate',
  challenging: 'Challenging',
}

export function defaultRateUnit(type: ServiceInventoryType): ServiceRateUnit {
  if (type === 'stay') return 'per_night'
  if (type === 'transport') return 'per_transfer'
  if (type === 'vehicle') return 'per_day'
  return 'per_person'
}

export function serviceDetailsSummary(service: ServiceInventory): string {
  if (service.type === 'stay' && service.stayDetails) {
    const stars = service.stayDetails.starRating
      ? ` · ${service.stayDetails.starRating}★`
      : ''
    return `${STAY_PROPERTY_TYPE_LABELS[service.stayDetails.propertyType]}${stars} · ${service.stayDetails.amenities.length} amenities`
  }
  if (service.type === 'transport' && service.transportDetails) {
    const route =
      service.transportDetails.origin && service.transportDetails.destinationPoint
        ? `${service.transportDetails.origin} → ${service.transportDetails.destinationPoint}`
        : 'Route not set'
    const duration = service.transportDetails.durationHours
      ? ` · ${service.transportDetails.durationHours}h`
      : ''
    return `${TRANSPORT_MODE_LABELS[service.transportDetails.mode]} · ${route}${duration}`
  }
  if (service.type === 'vehicle' && service.vehicleDetails) {
    const model = service.vehicleDetails.model
      ? ` · ${service.vehicleDetails.model}`
      : ''
    const seats = service.vehicleDetails.seatCapacity
      ? ` · ${service.vehicleDetails.seatCapacity} seats`
      : ''
    return `${VEHICLE_TYPE_LABELS[service.vehicleDetails.vehicleType]}${model}${seats}`
  }
  if (service.type === 'activity' && service.activityDetails) {
    const duration = service.activityDetails.durationHours
      ? ` · ${service.activityDetails.durationHours}h`
      : ''
    return `${ACTIVITY_CATEGORY_LABELS[service.activityDetails.category]} · ${ACTIVITY_DIFFICULTY_LABELS[service.activityDetails.difficulty]}${duration}`
  }
  return 'Details not set'
}
