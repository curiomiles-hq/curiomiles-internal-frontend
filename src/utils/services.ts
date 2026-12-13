import type {
  ActivityCategory,
  ActivityDifficulty,
  ServiceInventory,
  ServiceInventoryType,
  StayMeal,
  StayPropertyType,
  VehicleType,
} from '../api/types'

export const SERVICE_INVENTORY_TYPES: ServiceInventoryType[] = ['stay', 'vehicle', 'activity']

export const SERVICE_TYPE_LABELS: Record<ServiceInventoryType, string> = {
  stay: 'Stay',
  vehicle: 'Vehicle',
  activity: 'Activity',
}

export const SERVICE_TYPE_PLURALS: Record<ServiceInventoryType, string> = {
  stay: 'Stays',
  vehicle: 'Vehicles',
  activity: 'Activities',
}

export const SERVICE_TYPE_DESCRIPTIONS: Record<ServiceInventoryType, string> = {
  stay: 'Hotels, resorts, villas, homestays, and other accommodation.',
  vehicle: 'Cars, SUVs, vans, coaches, bikes, and other fleet inventory.',
  activity: 'Tours, experiences, adventures, culture, food, and wellness.',
}

export const SERVICE_STATUS_LABELS = {
  active: 'Active',
  inactive: 'Inactive',
} as const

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

export const VEHICLE_TYPE_LABELS: Record<VehicleType, string> = {
  car: 'Car',
  suv: 'SUV',
  van: 'Van',
  coach: 'Coach',
  bus: 'Bus',
  bike: 'Bike',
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

export function serviceCoverImage(service: ServiceInventory): string | null {
  return (
    service.stayDetails?.images[0] ??
    service.vehicleDetails?.images[0] ??
    service.activityDetails?.images[0] ??
    null
  )
}

export function serviceDetailsSummary(service: ServiceInventory): string {
  if (service.type === 'stay' && service.stayDetails) {
    const stars = service.stayDetails.starRating
      ? ` · ${service.stayDetails.starRating}★`
      : ''
    return `${STAY_PROPERTY_TYPE_LABELS[service.stayDetails.propertyType]}${stars} · ${service.stayDetails.amenities.length} amenities`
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
