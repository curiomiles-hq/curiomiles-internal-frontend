export const STAY_TYPES = [
  'Hotel',
  'Hostel',
  'Camp',
  'Homestay',
  'Resort',
  'Villa',
] as const
export type StayType = (typeof STAY_TYPES)[number]

export const HOTEL_CATEGORIES = ['Budget', 'Standard', 'Premium'] as const
export type HotelCategory = (typeof HOTEL_CATEGORIES)[number]

export type StarRating = 1 | 2 | 3 | 4 | 5
export const STAR_RATINGS: StarRating[] = [5, 4, 3, 2, 1]

export const ROOM_OPTIONS = ['Single Sharing', 'Double Sharing', 'Triple Sharing'] as const
export type RoomOption = (typeof ROOM_OPTIONS)[number]

export const STANDARD_AMENITIES = [
  'Wifi',
  'Breakfast',
  'Lift',
  'Pool',
  'Gym',
  'Spa',
  'Parking',
  'Restaurant',
  'Room Heater',
  'Hot Water',
  'PickUp/Drop',
] as const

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

export const DESTINATIONS = ['Himachal', 'Ladakh', 'Spiti', 'Uttarakhand'] as const
export type Destination = (typeof DESTINATIONS)[number]

export interface StayPhoto {
  id: string
  url: string
  tag: PhotoTag
  alt: string
}

export interface Stay {
  id: string
  name: string
  destination: Destination
  type: StayType
  hotelCategory: HotelCategory
  starRating: StarRating
  roomOptions: RoomOption[]
  mapPinUrl: string
  amenities: string[]
  photos: StayPhoto[]
  status: StayStatus
  vendorPocName: string
  vendorPocNumber: string
}

const IMG = {
  resort: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80',
  hotel: 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=800&q=80',
  hotelLobby:
    'https://images.unsplash.com/photo-1564501049412-61c2a3083791?auto=format&fit=crop&w=800&q=80',
  room: 'https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=800&q=80',
  roomTwo:
    'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=80',
  roomThree:
    'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=800&q=80',
  pool: 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=800&q=80',
  villa: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80',
  cabin: 'https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=800&q=80',
  camp: 'https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?auto=format&fit=crop&w=800&q=80',
  tent: 'https://images.unsplash.com/photo-1478131143081-80f7f84ca84d?auto=format&fit=crop&w=800&q=80',
  dining: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=800&q=80',
  mountains:
    'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=800&q=80',
  lake: 'https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=800&q=80',
} as const

function buildPhotos(
  stayId: string,
  items: Array<{ url: string; tag: PhotoTag; alt: string }>,
): StayPhoto[] {
  return items.map((item, index) => ({
    id: `${stayId}-photo-${index + 1}`,
    ...item,
  }))
}

export const STAYS: Stay[] = [
  {
    id: 'stay-kasauli-pines',
    name: 'The Kasauli Pines',
    destination: 'Himachal',
    type: 'Hotel',
    hotelCategory: 'Premium',
    starRating: 4,
    roomOptions: ['Single Sharing', 'Double Sharing'],
    mapPinUrl: 'https://www.google.com/maps/search/?api=1&query=Kasauli%2C+Himachal+Pradesh',
    amenities: [
      'Wifi',
      'Breakfast',
      'Parking',
      'Restaurant',
      'Room Heater',
      'Hot Water',
      'PickUp/Drop',
    ],
    photos: buildPhotos('stay-kasauli-pines', [
      { url: IMG.hotel, tag: 'Exterior', alt: 'The Kasauli Pines exterior' },
      { url: IMG.room, tag: 'Room', alt: 'Deluxe room at The Kasauli Pines' },
      { url: IMG.mountains, tag: 'View', alt: 'Mountain view from The Kasauli Pines' },
    ]),
    status: 'Active',
    vendorPocName: 'Rohit Thakur',
    vendorPocNumber: '+91 98160 44210',
  },
  {
    id: 'stay-cedar-valley-homestay',
    name: 'Cedar Valley Homestay',
    destination: 'Himachal',
    type: 'Homestay',
    hotelCategory: 'Standard',
    starRating: 3,
    roomOptions: ['Double Sharing', 'Triple Sharing'],
    mapPinUrl: 'https://www.google.com/maps/search/?api=1&query=Manali%2C+Himachal+Pradesh',
    amenities: [
      'Wifi',
      'Breakfast',
      'Parking',
      'Room Heater',
      'Hot Water',
      'Bonfire',
    ],
    photos: buildPhotos('stay-cedar-valley-homestay', [
      { url: IMG.cabin, tag: 'Exterior', alt: 'Cedar Valley Homestay exterior' },
      { url: IMG.roomTwo, tag: 'Room', alt: 'Bedroom at Cedar Valley Homestay' },
      { url: IMG.mountains, tag: 'View', alt: 'Valley view from Cedar Valley Homestay' },
    ]),
    status: 'Active',
    vendorPocName: 'Meera Sharma',
    vendorPocNumber: '+91 98165 22187',
  },
  {
    id: 'stay-manali-backpacker-hostel',
    name: 'Manali Backpacker Hostel',
    destination: 'Himachal',
    type: 'Hostel',
    hotelCategory: 'Budget',
    starRating: 2,
    roomOptions: ['Single Sharing', 'Double Sharing', 'Triple Sharing'],
    mapPinUrl: 'https://www.google.com/maps/search/?api=1&query=Old+Manali%2C+Himachal+Pradesh',
    amenities: [
      'Wifi',
      'Breakfast',
      'Parking',
      'Hot Water',
      'Bonfire',
      'Common Kitchen',
    ],
    photos: buildPhotos('stay-manali-backpacker-hostel', [
      { url: IMG.roomThree, tag: 'Room', alt: 'Dorm room at Manali Backpacker Hostel' },
      { url: IMG.hotel, tag: 'Exterior', alt: 'Manali Backpacker Hostel exterior' },
      { url: IMG.hotelLobby, tag: 'Reception', alt: 'Reception at Manali Backpacker Hostel' },
    ]),
    status: 'Active',
    vendorPocName: 'Aman Rana',
    vendorPocNumber: '+91 70182 33490',
  },
  {
    id: 'stay-spiti-eco-camp',
    name: 'Spiti Eco Camp',
    destination: 'Spiti',
    type: 'Camp',
    hotelCategory: 'Budget',
    starRating: 2,
    roomOptions: ['Triple Sharing'],
    mapPinUrl: 'https://www.google.com/maps/search/?api=1&query=Langza%2C+Spiti%2C+Himachal+Pradesh',
    amenities: ['Breakfast', 'Parking', 'Room Heater', 'Hot Water', 'Bonfire'],
    photos: buildPhotos('stay-spiti-eco-camp', [
      { url: IMG.camp, tag: 'Exterior', alt: 'Spiti Eco Camp tents' },
      { url: IMG.tent, tag: 'Room', alt: 'Tent interior at Spiti Eco Camp' },
      { url: IMG.mountains, tag: 'View', alt: 'Spiti valley view from the camp' },
    ]),
    status: 'Active',
    vendorPocName: 'Tenzin Norbu',
    vendorPocNumber: '+91 94180 55231',
  },
  {
    id: 'stay-kaza-grand-hotel',
    name: 'Kaza Grand Hotel',
    destination: 'Spiti',
    type: 'Hotel',
    hotelCategory: 'Standard',
    starRating: 3,
    roomOptions: ['Single Sharing', 'Double Sharing'],
    mapPinUrl: 'https://www.google.com/maps/search/?api=1&query=Kaza%2C+Spiti%2C+Himachal+Pradesh',
    amenities: ['Wifi', 'Lift', 'Parking', 'Restaurant', 'Room Heater', 'Hot Water'],
    photos: buildPhotos('stay-kaza-grand-hotel', [
      { url: IMG.hotel, tag: 'Exterior', alt: 'Kaza Grand Hotel exterior' },
      { url: IMG.room, tag: 'Room', alt: 'Room at Kaza Grand Hotel' },
      { url: IMG.dining, tag: 'Dining', alt: 'Dining area at Kaza Grand Hotel' },
    ]),
    status: 'Inactive',
    vendorPocName: 'Sonam Angdu',
    vendorPocNumber: '+91 94182 11876',
  },
  {
    id: 'stay-spiti-stone-house',
    name: 'Spiti Stone House',
    destination: 'Spiti',
    type: 'Homestay',
    hotelCategory: 'Budget',
    starRating: 3,
    roomOptions: ['Double Sharing', 'Triple Sharing'],
    mapPinUrl: 'https://www.google.com/maps/search/?api=1&query=Komic%2C+Spiti%2C+Himachal+Pradesh',
    amenities: ['Wifi', 'Breakfast', 'Parking', 'Room Heater', 'Hot Water'],
    photos: buildPhotos('stay-spiti-stone-house', [
      { url: IMG.cabin, tag: 'Exterior', alt: 'Spiti Stone House exterior' },
      { url: IMG.roomTwo, tag: 'Room', alt: 'Room at Spiti Stone House' },
      { url: IMG.mountains, tag: 'View', alt: 'Village view from Spiti Stone House' },
    ]),
    status: 'Active',
    vendorPocName: 'Dolma Tsering',
    vendorPocNumber: '+91 94592 77104',
  },
  {
    id: 'stay-leh-heritage-villa',
    name: 'Leh Heritage Villa',
    destination: 'Ladakh',
    type: 'Villa',
    hotelCategory: 'Premium',
    starRating: 5,
    roomOptions: ['Single Sharing', 'Double Sharing', 'Triple Sharing'],
    mapPinUrl: 'https://www.google.com/maps/search/?api=1&query=Leh%2C+Ladakh',
    amenities: [
      'Wifi',
      'Breakfast',
      'Lift',
      'Spa',
      'Parking',
      'Restaurant',
      'Room Heater',
      'Hot Water',
      'PickUp/Drop',
    ],
    photos: buildPhotos('stay-leh-heritage-villa', [
      { url: IMG.villa, tag: 'Exterior', alt: 'Leh Heritage Villa exterior' },
      { url: IMG.room, tag: 'Room', alt: 'Heritage room at Leh Heritage Villa' },
      { url: IMG.hotelLobby, tag: 'Reception', alt: 'Reception at Leh Heritage Villa' },
      { url: IMG.mountains, tag: 'View', alt: 'Ladakh mountain view' },
    ]),
    status: 'Active',
    vendorPocName: 'Stanzin Dorjay',
    vendorPocNumber: '+91 96229 40018',
  },
  {
    id: 'stay-pangong-lake-view-resort',
    name: 'Pangong Lake View Resort',
    destination: 'Ladakh',
    type: 'Resort',
    hotelCategory: 'Standard',
    starRating: 4,
    roomOptions: ['Double Sharing', 'Triple Sharing'],
    mapPinUrl: 'https://www.google.com/maps/search/?api=1&query=Pangong+Tso%2C+Ladakh',
    amenities: [
      'Wifi',
      'Breakfast',
      'Parking',
      'Restaurant',
      'Hot Water',
      'PickUp/Drop',
      'Oxygen Cylinder',
    ],
    photos: buildPhotos('stay-pangong-lake-view-resort', [
      { url: IMG.lake, tag: 'View', alt: 'Pangong Lake view from the resort' },
      { url: IMG.resort, tag: 'Exterior', alt: 'Pangong Lake View Resort exterior' },
      { url: IMG.roomThree, tag: 'Room', alt: 'Room at Pangong Lake View Resort' },
    ]),
    status: 'Active',
    vendorPocName: 'Tsering Wangchuk',
    vendorPocNumber: '+91 94190 62275',
  },
  {
    id: 'stay-nubra-valley-camp',
    name: 'Nubra Valley Camp',
    destination: 'Ladakh',
    type: 'Camp',
    hotelCategory: 'Budget',
    starRating: 1,
    roomOptions: ['Triple Sharing'],
    mapPinUrl: 'https://www.google.com/maps/search/?api=1&query=Nubra+Valley%2C+Ladakh',
    amenities: [
      'Breakfast',
      'Parking',
      'Room Heater',
      'Hot Water',
      'PickUp/Drop',
      'Bonfire',
    ],
    photos: buildPhotos('stay-nubra-valley-camp', [
      { url: IMG.tent, tag: 'Exterior', alt: 'Nubra Valley Camp tent' },
      { url: IMG.roomThree, tag: 'Room', alt: 'Tent interior at Nubra Valley Camp' },
      { url: IMG.mountains, tag: 'View', alt: 'Nubra Valley view' },
    ]),
    status: 'Inactive',
    vendorPocName: 'Phuntsog Angmo',
    vendorPocNumber: '+91 95964 81032',
  },
  {
    id: 'stay-rishikesh-riverside-hostel',
    name: 'Rishikesh Riverside Hostel',
    destination: 'Uttarakhand',
    type: 'Hostel',
    hotelCategory: 'Budget',
    starRating: 2,
    roomOptions: ['Single Sharing', 'Double Sharing', 'Triple Sharing'],
    mapPinUrl: 'https://www.google.com/maps/search/?api=1&query=Rishikesh%2C+Uttarakhand',
    amenities: [
      'Wifi',
      'Breakfast',
      'Lift',
      'Pool',
      'Gym',
      'Parking',
      'Restaurant',
      'Hot Water',
      'Yoga Deck',
      'River View Deck',
    ],
    photos: buildPhotos('stay-rishikesh-riverside-hostel', [
      { url: IMG.resort, tag: 'Exterior', alt: 'Rishikesh Riverside Hostel exterior' },
      { url: IMG.roomTwo, tag: 'Room', alt: 'Room at Rishikesh Riverside Hostel' },
      { url: IMG.dining, tag: 'Dining', alt: 'Cafe at Rishikesh Riverside Hostel' },
    ]),
    status: 'Active',
    vendorPocName: 'Karan Bisht',
    vendorPocNumber: '+91 78959 21044',
  },
  {
    id: 'stay-mussoorie-cloud-nine-resort',
    name: 'Mussoorie Cloud Nine Resort',
    destination: 'Uttarakhand',
    type: 'Resort',
    hotelCategory: 'Premium',
    starRating: 5,
    roomOptions: ['Single Sharing', 'Double Sharing', 'Triple Sharing'],
    mapPinUrl: 'https://www.google.com/maps/search/?api=1&query=Mussoorie%2C+Uttarakhand',
    amenities: [
      'Wifi',
      'Breakfast',
      'Lift',
      'Pool',
      'Gym',
      'Spa',
      'Parking',
      'Restaurant',
      'Room Heater',
      'Hot Water',
      'PickUp/Drop',
    ],
    photos: buildPhotos('stay-mussoorie-cloud-nine-resort', [
      { url: IMG.resort, tag: 'Exterior', alt: 'Mussoorie Cloud Nine Resort exterior' },
      { url: IMG.room, tag: 'Room', alt: 'Room at Mussoorie Cloud Nine Resort' },
      { url: IMG.pool, tag: 'Pool', alt: 'Pool at Mussoorie Cloud Nine Resort' },
      { url: IMG.mountains, tag: 'View', alt: 'Mountain view from the resort' },
    ]),
    status: 'Active',
    vendorPocName: 'Nisha Negi',
    vendorPocNumber: '+91 98375 66421',
  },
  {
    id: 'stay-auli-ski-chalet',
    name: 'Auli Ski Chalet',
    destination: 'Uttarakhand',
    type: 'Villa',
    hotelCategory: 'Premium',
    starRating: 4,
    roomOptions: ['Single Sharing', 'Double Sharing'],
    mapPinUrl: 'https://www.google.com/maps/search/?api=1&query=Auli%2C+Uttarakhand',
    amenities: [
      'Wifi',
      'Breakfast',
      'Parking',
      'Room Heater',
      'Hot Water',
      'Ski Storage',
      'Fireplace',
    ],
    photos: buildPhotos('stay-auli-ski-chalet', [
      { url: IMG.cabin, tag: 'Exterior', alt: 'Auli Ski Chalet exterior' },
      { url: IMG.roomThree, tag: 'Room', alt: 'Room at Auli Ski Chalet' },
      { url: IMG.mountains, tag: 'View', alt: 'Auli ski slopes view' },
    ]),
    status: 'Active',
    vendorPocName: 'Deepak Rawat',
    vendorPocNumber: '+91 94120 17863',
  },
]

export const ALL_AMENITIES: string[] = Array.from(
  new Set([...STANDARD_AMENITIES, ...STAYS.flatMap((stay) => stay.amenities)]),
).sort((left, right) => left.localeCompare(right))
