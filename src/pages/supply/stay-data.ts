export const STAR_RATINGS: number[] = [5, 4, 3, 2, 1]

export const PHOTO_TAGS = [
  'Room',
  'Reception',
  'Exterior',
  'Lobby',
  'Dining',
  'Pool',
  'Spa',
  'Bathroom',
  'View',
  'Other',
] as const
export type PhotoTag = (typeof PHOTO_TAGS)[number]

export const STAY_STATUSES = ['Active', 'Inactive'] as const
export type StayStatus = (typeof STAY_STATUSES)[number]

export interface StayOptionRef {
  id: string
  name: string
}

export interface StayOptions {
  types: StayOptionRef[]
  hotelCategories: StayOptionRef[]
  roomOptions: StayOptionRef[]
  amenities: StayOptionRef[]
}

export interface StayPhoto {
  url: string
  tag: PhotoTag
  alt?: string
}

export interface Stay {
  id: string
  name: string
  destinationId: string | null
  destination: string
  locationId: string | null
  location: string
  type: StayOptionRef
  hotelCategory: StayOptionRef
  starRating: number
  roomOptions: StayOptionRef[]
  mapPinUrl: string
  amenities: StayOptionRef[]
  photos: StayPhoto[]
  status: StayStatus
  vendorPocName: string
  vendorPocCountryCode: string
  vendorPocNumber: string
}
