export const SUPPLY_OPTION_CATEGORIES = [
  'stay_type',
  'hotel_category',
  'room_option',
  'amenity',
  'transport_kind',
  'transport_driven_by',
  'activity_category',
] as const
export type SupplyOptionCategory = (typeof SUPPLY_OPTION_CATEGORIES)[number]

export interface SupplyOptionRef {
  id: string
  name: string
}

export interface SupplyOptionItem extends SupplyOptionRef {
  category: SupplyOptionCategory
}

export interface SupplyOptionsGroups {
  stayTypes: SupplyOptionRef[]
  hotelCategories: SupplyOptionRef[]
  roomOptions: SupplyOptionRef[]
  amenities: SupplyOptionRef[]
  transportKinds: SupplyOptionRef[]
  transportDrivenBy: SupplyOptionRef[]
  activityCategories: SupplyOptionRef[]
}

export type SupplyOptionsGroupKey = keyof SupplyOptionsGroups

export interface SupplyOptionTab {
  category: SupplyOptionCategory
  label: string
  groupKey: SupplyOptionsGroupKey
}

export const SUPPLY_OPTION_TABS: SupplyOptionTab[] = [
  { category: 'stay_type', label: 'Stay types', groupKey: 'stayTypes' },
  { category: 'hotel_category', label: 'Hotel categories', groupKey: 'hotelCategories' },
  { category: 'room_option', label: 'Room options', groupKey: 'roomOptions' },
  { category: 'amenity', label: 'Amenities', groupKey: 'amenities' },
  { category: 'transport_kind', label: 'Transport kinds', groupKey: 'transportKinds' },
  { category: 'transport_driven_by', label: 'Driven by', groupKey: 'transportDrivenBy' },
  { category: 'activity_category', label: 'Activity categories', groupKey: 'activityCategories' },
]
