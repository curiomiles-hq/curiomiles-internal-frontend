export type AccessStatus = 'active' | 'inactive'
export type InternalUserStatus = AccessStatus | 'suspended'
export type DataSource = 'reference' | 'custom'

export interface Department {
  id: string
  name: string
  code: string
  description: string | null
  status: AccessStatus
  createdAt: string
  updatedAt: string
}

export interface Designation {
  id: string
  name: string
  code: string
  description: string | null
  status: AccessStatus
  createdAt: string
  updatedAt: string
}

export interface InternalRole {
  id: string
  name: string
  code: string
  description: string | null
  permissions: string[]
  status: AccessStatus
  isSystem: boolean
  createdAt: string
  updatedAt: string
}

export interface InternalGroup {
  id: string
  name: string
  code: string
  description: string | null
  roleIds: string[]
  status: AccessStatus
  createdAt: string
  updatedAt: string
}

export interface InternalUser {
  id: string
  name: string
  email: string
  googleLinked: boolean
  departmentId: string | null
  designationId: string | null
  roleIds: string[]
  groupIds: string[]
  status: InternalUserStatus
  lastLoginAt: string | null
  createdAt: string
  updatedAt: string
}

export interface InternalUserDetail extends InternalUser {
  department: Department | null
  designation: Designation | null
  roles: InternalRole[]
  groups: InternalGroup[]
}

export interface PermissionCatalogItem {
  code: string
  description: string
}

export interface AuthSession {
  accessToken: string
  tokenType: 'Bearer'
  expiresIn: string
  user: InternalUser
  roles: InternalRole[]
  groups: InternalGroup[]
  permissions: string[]
}

export interface AuthProfile {
  user: InternalUser
  roles: InternalRole[]
  groups: InternalGroup[]
  permissions: string[]
}

export interface PageMeta {
  total: number
  page: number
  limit: number
  totalPages: number
}

export interface Paginated<T> {
  data: T[]
  meta: PageMeta
}

export interface ApiErrorDetail {
  path: string
  message: string
}

export interface ApiErrorBody {
  error: {
    code: string
    message: string
    details?: ApiErrorDetail[]
  }
}

export interface Region {
  id: string
  name: string
  type: 'continent' | 'subregion'
  parent: string | null
  lat: number | null
  lng: number | null
  countryCount: number
  source: DataSource
}

export interface Country {
  id: string
  name: string
  lat: number
  lng: number
  region: string
  subregion: string | null
  currencies: string[]
  source: 'reference'
}

export interface Currency {
  id: string
  name: string
  native: string
  symbol: string
  symbolNative: string
  numeric: string | null
  decimals: number
  source: DataSource
}

export interface City {
  id: string
  name: string
  lat: number
  lng: number
  country: string
  region: string
  subregion: string | null
  admin1: string | null
  admin2: string | null
  source: DataSource
}

export interface CityDetail {
  id: string
  name: string
  lat: number
  lng: number
  subregion: string | null
  admin1: string | null
  admin2: string | null
  source: DataSource
  country: Country
  region: Region
  currencies: Currency[]
}

export interface PageParams {
  page?: number
  limit?: number
}

export interface CityListParams extends PageParams {
  country?: string
  region?: string
  subregion?: string
  admin1?: string
  q?: string
}

export interface LeadInfo {
  name: string
  phoneNumber: string
  destination: string
  email: string
  autoLeadCreationTime: string
}

export interface LeadSource {
  leadSourceUrl: string
  leadSourcePosition: string
}

export interface LeadUtmSource {
  utmSource: string
  utmMedium: string
  utmCampaign: string
  utmTerm: string
  utmId: string
  ad: string
  adId: string
  adName: string
  campaignId: string
  campaignName: string
  campaignType: string
}

export type LeadUtmField = keyof LeadUtmSource
export type LeadUtmFilters = Partial<Record<LeadUtmField, string>>
export type LeadUtmOptions = Record<LeadUtmField, string[]>

export type LeadStatus = 'fresh' | 'follow_up' | 'lost' | 'won' | 'unassigned'
export type LeadAgeStage = 'fresh' | 'warm' | 'aging' | 'stale' | 'cold'
export type LeadActivityChannel = 'call' | 'email' | 'whatsapp' | 'meeting' | 'other'
export type LeadBookingKind = 'trip' | 'service'
export type BookingAddOnService =
  | 'single_room_sharing'
  | 'double_room_sharing'
  | 'visa'
  | 'travel_insurance'
  | 'early_check_in'
  | 'other'
export type BookingDeductibleService = 'base_package'

export interface BookingPrimaryTraveller {
  name: string
  email: string
  mobileCountryCode: string
  mobileNumber: string
  whatsappNumber: string
}

export interface BookingPricing {
  lineId: string | null
  label: string
  costToUs: number | null
  baseCost: number | null
  slashedCost: number | null
  cost: number | null
}

export interface BookingAddOn {
  id: string
  service: BookingAddOnService
  travellers: number
  costToUsPerPerson: number | null
  sellingAmountPerPerson: number | null
  discountPerPerson: number | null
  notes: string
}

export interface BookingDeductible {
  id: string
  service: BookingDeductibleService
  travellers: number
  sellingPricePerPerson: number | null
  costToUsPerPerson: number | null
  notes: string
}

export interface LeadAgeInfo {
  stage: LeadAgeStage
  label: string
  ageHours: number
}

export interface AssignedUser {
  userId: string
  name: string
  email: string
}

export interface SalesProfile {
  budget: number | null
  travelDate: string | null
  travellers: number | null
  requirements: string
}

export interface LeadActivity {
  id: string
  channel: LeadActivityChannel
  summary: string
  occurredAt: string
  createdBy: { userId: string; name: string }
  createdAt: string
}

export interface LeadNote {
  id: string
  text: string
  createdBy: { userId: string; name: string }
  createdAt: string
}

export interface LeadBooking {
  id: string
  kind: LeadBookingKind
  tripId: string | null
  tripTitle: string | null
  tripCode: string | null
  title: string
  destination: string
  travellers: number | null
  startDate: string | null
  endDate: string | null
  serviceType: string | null
  serviceDate: string | null
  amount: number | null
  notes: string
  primaryTraveller: BookingPrimaryTraveller | null
  pricing: BookingPricing | null
  discountPerPerson: number | null
  addOns: BookingAddOn[]
  deductibles: BookingDeductible[]
  createdBy: { userId: string; name: string }
  createdAt: string
}

export interface FreshLead {
  id: string
  leadInfo: LeadInfo
  leadSource: LeadSource
  leadUtmSource: LeadUtmSource
  status: LeadStatus
  isHot: boolean
  assignedTo: AssignedUser | null
  salesProfile: SalesProfile
  activities: LeadActivity[]
  notes: LeadNote[]
  bookings: LeadBooking[]
  age: LeadAgeInfo
  createdAt: string
  updatedAt: string
}

export interface CrmAssignee {
  id: string
  name: string
  email: string
}

export interface SalesPerformanceTotals {
  totalLeads: number
  assignedLeads: number
  wonLeads: number
  conversionRate: number
  totalBookings: number
  totalRevenue: number
}

export interface DestinationPerformance {
  destination: string
  bookings: number
  revenue: number
}

export interface SalespersonPerformance {
  userId: string
  name: string
  assignedLeads: number
  wonLeads: number
  conversionRate: number
  bookings: number
  revenue: number
}

export interface SalesPerformance {
  totals: SalesPerformanceTotals
  destinations: DestinationPerformance[]
  salespeople: SalespersonPerformance[]
}

export interface FreshLeadListParams extends PageParams {
  q?: string
  from?: string
  to?: string
  status?: LeadStatus
  isHot?: boolean
  assignedTo?: string
  utm?: LeadUtmFilters
}

export interface UpdateFreshLeadInput {
  leadInfo?: Partial<Pick<LeadInfo, 'name' | 'phoneNumber' | 'destination' | 'email'>>
  leadSource?: Partial<LeadSource>
  leadUtmSource?: Partial<LeadUtmSource>
  status?: LeadStatus
  isHot?: boolean
  assignedToId?: string | null
  salesProfile?: Partial<SalesProfile>
}

export interface AddLeadActivityInput {
  channel: LeadActivityChannel
  summary: string
  occurredAt?: string
}

export interface AddLeadNoteInput {
  text: string
}

export interface AddLeadBookingInput {
  kind: LeadBookingKind
  tripId?: string | null
  title: string
  destination?: string
  travellers?: number | null
  startDate?: string | null
  endDate?: string | null
  serviceType?: string | null
  serviceDate?: string | null
  amount?: number | null
  notes?: string
  primaryTraveller?: BookingPrimaryTraveller | null
  pricing?: BookingPricing | null
  discountPerPerson?: number | null
  addOns?: BookingAddOn[]
  deductibles?: BookingDeductible[]
}

export type TripOperatedBy = 'in_house' | 'partner'
export type TripVisibility = 'public' | 'internal'
export type TripLifecycle = 'draft' | 'in_review' | 'published'
export type TripType = 'community' | 'customised'
export type TripDepartureMode = 'fixed_dates' | 'on_request'
export type TripItineraryMode =
  | 'starts_on_day_1'
  | 'starts_with_overnight_journey'
  | 'ends_with_overnight_journey'
export type TripDayKind = 'start' | 'day' | 'end'
export type TripDayComponentType = 'stay' | 'transfer' | 'activity' | 'meal'
export type TripTransferMode = 'roadways' | 'waterways' | 'airways'
export type TripMeal = 'breakfast' | 'lunch' | 'dinner'

export interface TripStayComponent {
  id: string
  type: 'stay'
  serviceId: string | null
  name: string
}

export interface TripTransferComponent {
  id: string
  type: 'transfer'
  fromDestinationId: string
  toDestinationId: string
  travelTimeMinutes: number
  mode: TripTransferMode
}

export interface TripActivityComponent {
  id: string
  type: 'activity'
  serviceId: string | null
  name: string
}

export interface TripMealComponent {
  id: string
  type: 'meal'
  meals: TripMeal[]
  title: string
}

export type TripDayComponent =
  | TripStayComponent
  | TripTransferComponent
  | TripActivityComponent
  | TripMealComponent

export type TripDayComponentInput =
  | { id?: string; type: 'stay'; serviceId?: string | null; name: string }
  | {
      id?: string
      type: 'transfer'
      fromDestinationId: string
      toDestinationId: string
      travelTimeMinutes: number
      mode: TripTransferMode
    }
  | { id?: string; type: 'activity'; serviceId?: string | null; name: string }
  | { id?: string; type: 'meal'; meals: TripMeal[]; title?: string }

export interface TripDestination {
  cityId: string
  name: string
  countryId: string
  countryName: string
  regionId: string
  regionName: string
  isPrimary: boolean
}

export interface TripItineraryDay {
  id: string
  kind: TripDayKind
  dayNumber: number | null
  label: string
  title: string
  overnightIn: string
  description: string
  components: TripDayComponent[]
}

export interface TripHeroMedia {
  desktopImageUrl: string
  desktopImageAlt: string
  mobileImageUrl: string
  mobileImageAlt: string
}

export interface TripFomoBadges {
  womenTravellersInterested: boolean
  seatsLeft: number | null
  peopleInterested: number | null
  almostBooked: boolean
}

export interface TripVibeMeter {
  rating: number
  description: string
  fomo: TripFomoBadges
}

export interface TripReview {
  id: string
  reviewerName: string
  rating: number
  title: string
  comment: string
}

export interface TripCaptain {
  name: string
  phone: string
  email: string
}

export interface TripFaq {
  id: string
  question: string
  answer: string
}

export interface TripContentBlock {
  id: string
  type: string
  data: Record<string, unknown>
}

export interface TripContent {
  time: number | null
  version: string
  blocks: TripContentBlock[]
}

export interface Trip {
  productId: string
  operatedBy: TripOperatedBy
  title: string
  slug: string
  summary: string
  description: string
  visibility: TripVisibility
  lifecycle: TripLifecycle
  publishVersion: string
  tripCode: string | null
  tripType: TripType
  departureMode: TripDepartureMode
  destinations: TripDestination[]
  startDestinationId: string | null
  endDestinationId: string | null
  startPoint: string
  endPoint: string
  itineraryMode: TripItineraryMode
  durationDays: number
  itinerary: TripItineraryDay[]
  inclusions: string[]
  exclusions: string[]
  heroMedia: TripHeroMedia
  vibeMeter: TripVibeMeter
  reviews: TripReview[]
  tripCaptain: TripCaptain | null
  faqs: TripFaq[]
  content: TripContent
  createdAt: string
  updatedAt: string
}

export interface TripListParams extends PageParams {
  q?: string
  lifecycle?: TripLifecycle
  visibility?: TripVisibility
}

export interface TripDestinationInput {
  cityId: string
  isPrimary?: boolean
}

export interface TripItineraryDayInput {
  id?: string
  kind: TripDayKind
  dayNumber?: number | null
  title?: string
  overnightIn?: string
  description?: string
  components?: TripDayComponentInput[]
}

export interface CreateTripInput {
  operatedBy?: TripOperatedBy
  title: string
  slug: string
  summary?: string
  description?: string
  visibility?: TripVisibility
  lifecycle?: TripLifecycle
  publishVersion?: string
  tripCode?: string | null
  tripType?: TripType
  departureMode?: TripDepartureMode
  destinations?: TripDestinationInput[]
  startDestinationId?: string | null
  endDestinationId?: string | null
  startPoint?: string
  endPoint?: string
  itineraryMode?: TripItineraryMode
  durationDays?: number
  itinerary?: TripItineraryDayInput[]
  inclusions?: string[]
  exclusions?: string[]
  heroMedia?: TripHeroMedia
  vibeMeter?: TripVibeMeter
  reviews?: Array<Omit<TripReview, 'id'> & { id?: string }>
  tripCaptain?: TripCaptain | null
  faqs?: Array<Omit<TripFaq, 'id'> & { id?: string }>
  content?: TripContent
}

export type UpdateTripInput = Partial<CreateTripInput>

export type TripCostingCategory = 'accommodation' | 'transport'
export type AccommodationSharing = 'single' | 'double' | 'triple' | 'other'

export interface TripAccommodationCostingLine {
  id: string
  category: 'accommodation'
  label: string
  sharing: AccommodationSharing
  costToUs: number
  baseCost: number
  slashedCost: number
  cost: number
}

export interface TripTransportCostingLine {
  id: string
  category: 'transport'
  label: string
  vehicleId: string
  vehicleName: string
  costToUs: number
  baseCost: number
  slashedCost: number
  cost: number
}

export type TripCostingLine = TripAccommodationCostingLine | TripTransportCostingLine

export type TripCostingLineInput =
  | {
      id?: string
      category: 'accommodation'
      sharing: AccommodationSharing
      label?: string
      costToUs: number
      baseCost: number
      slashedCost: number
      cost: number
    }
  | {
      id?: string
      category: 'transport'
      vehicleId: string
      vehicleName?: string
      label?: string
      costToUs: number
      baseCost: number
      slashedCost: number
      cost: number
    }

export interface TripCosting {
  tripId: string
  lines: TripCostingLine[]
  updatedAt: string | null
}

export interface TripBatch {
  id: string
  tripId: string
  startDate: string
  endDate: string
  lines: TripCostingLine[]
  createdAt: string
  updatedAt: string
}

export interface CreateTripBatchInput {
  startDate: string
  endDate: string
  lines?: TripCostingLineInput[]
}

export interface UpdateTripBatchInput {
  startDate?: string
  endDate?: string
  lines?: TripCostingLineInput[]
}

export type ServiceInventoryType = 'stay' | 'vehicle' | 'activity'
export type ServiceInventoryStatus = 'active' | 'inactive'
export type StayPropertyType =
  | 'hotel'
  | 'resort'
  | 'villa'
  | 'homestay'
  | 'apartment'
  | 'guesthouse'
  | 'other'
export type StayMeal = 'breakfast' | 'lunch' | 'dinner'
export type VehicleType = 'car' | 'suv' | 'van' | 'coach' | 'bus' | 'bike' | 'other'
export type ActivityCategory =
  | 'sightseeing'
  | 'adventure'
  | 'culture'
  | 'food'
  | 'wellness'
  | 'water'
  | 'wildlife'
  | 'other'
export type ActivityDifficulty = 'easy' | 'moderate' | 'challenging'

export interface ServiceDestination {
  cityId: string
  name: string
  countryId: string
  countryName: string
  regionId: string
  regionName: string
}

export interface StayDetails {
  propertyType: StayPropertyType
  starRating: number | null
  checkInTime: string
  checkOutTime: string
  amenities: string[]
  meals: StayMeal[]
  images: string[]
}

export interface VehicleDetails {
  vehicleType: VehicleType
  model: string
  seatCapacity: number | null
  driverIncluded: boolean
  airConditioned: boolean
  images: string[]
}

export interface ActivityDetails {
  category: ActivityCategory
  durationHours: number | null
  difficulty: ActivityDifficulty
  minParticipants: number
  maxParticipants: number | null
  inclusions: string[]
  images: string[]
}

export interface ServiceInventory {
  id: string
  type: ServiceInventoryType
  name: string
  supplierName: string
  destination: ServiceDestination | null
  description: string
  status: ServiceInventoryStatus
  stayDetails: StayDetails | null
  vehicleDetails: VehicleDetails | null
  activityDetails: ActivityDetails | null
  createdAt: string
  updatedAt: string
}

export type ServiceInventoryMediaFilter = 'with_media' | 'without_media'

export interface ServiceInventoryDestinationOption {
  cityId: string
  name: string
  countryName: string
}

export interface ServiceInventoryListParams extends PageParams {
  q?: string
  type?: ServiceInventoryType
  status?: ServiceInventoryStatus
  destinationId?: string
  propertyType?: StayPropertyType
  vehicleType?: VehicleType
  activityCategory?: ActivityCategory
  media?: ServiceInventoryMediaFilter
}

export interface CreateServiceInventoryInput {
  type: ServiceInventoryType
  name: string
  supplierName: string
  destination: { cityId: string }
  description?: string
  status?: ServiceInventoryStatus
  stayDetails?: StayDetails
  vehicleDetails?: VehicleDetails
  activityDetails?: ActivityDetails
}

export type UpdateServiceInventoryInput = Partial<Omit<CreateServiceInventoryInput, 'type'>>

export type OpportunityStage = 'new' | 'qualified' | 'proposal' | 'won' | 'lost'

export interface Opportunity {
  id: string
  leadId: string | null
  name: string
  contactName: string
  email: string
  phoneNumber: string
  destination: string
  estimatedValue: number | null
  stage: OpportunityStage
  notes: string
  createdAt: string
  updatedAt: string
}

export interface CreateOpportunityInput {
  leadId?: string | null
  name: string
  contactName?: string
  email?: string
  phoneNumber?: string
  destination?: string
  estimatedValue?: number | null
  stage?: OpportunityStage
  notes?: string
}

export interface CreateCityInput {
  name: string
  country: string
  lat: number
  lng: number
  admin1?: string | null
  admin2?: string | null
}

export interface UpdateCityInput {
  name?: string
  country?: string
  lat?: number
  lng?: number
  admin1?: string | null
  admin2?: string | null
}

export interface DepartmentListParams extends PageParams {
  q?: string
  status?: AccessStatus
}

export interface DesignationListParams extends PageParams {
  q?: string
  status?: AccessStatus
}

export interface RoleListParams extends PageParams {
  q?: string
  status?: AccessStatus
}

export interface GroupListParams extends PageParams {
  q?: string
  status?: AccessStatus
}

export interface UserListParams extends PageParams {
  q?: string
  department?: string
  designation?: string
  role?: string
  group?: string
  status?: InternalUserStatus
}

export interface CreateUserInput {
  name: string
  email: string
  password: string
  departmentId?: string | null
  designationId?: string | null
  roleIds?: string[]
  groupIds?: string[]
  status?: InternalUserStatus
}

export interface UpdateUserInput {
  name?: string
  email?: string
  departmentId?: string | null
  designationId?: string | null
  roleIds?: string[]
  groupIds?: string[]
  status?: InternalUserStatus
}

export interface CreateDepartmentInput {
  name: string
  code: string
  description?: string | null
  status?: AccessStatus
}

export interface UpdateDepartmentInput {
  name?: string
  code?: string
  description?: string | null
  status?: AccessStatus
}

export interface CreateDesignationInput {
  name: string
  code: string
  description?: string | null
  status?: AccessStatus
}

export interface UpdateDesignationInput {
  name?: string
  code?: string
  description?: string | null
  status?: AccessStatus
}

export interface CreateRoleInput {
  name: string
  code: string
  description?: string | null
  permissions: string[]
  status?: AccessStatus
}

export interface UpdateRoleInput {
  name?: string
  code?: string
  description?: string | null
  permissions?: string[]
  status?: AccessStatus
}

export interface CreateGroupInput {
  name: string
  code: string
  description?: string | null
  roleIds?: string[]
  status?: AccessStatus
}

export interface UpdateGroupInput {
  name?: string
  code?: string
  description?: string | null
  roleIds?: string[]
  status?: AccessStatus
}
