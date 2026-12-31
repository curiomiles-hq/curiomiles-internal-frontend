export const PRODUCT_URL_PREFIX = 'curiomiles.com/trip/'

export const DEFAULT_VIBE_TITLE = 'Is this trip for me?'

export const PRODUCT_PACKAGE_TIERS = ['budget', 'standard', 'premium'] as const
export type ProductPackageTier = (typeof PRODUCT_PACKAGE_TIERS)[number]

export const PRODUCT_PACKAGE_TIER_LABELS: Record<ProductPackageTier, string> = {
  budget: 'Budget',
  standard: 'Standard',
  premium: 'Premium',
}

export interface ProductPackage {
  tier: ProductPackageTier
  displayName: string
}

export const PRODUCT_OPERATED_BY = ['in_house', 'partner', 'dmc'] as const
export type ProductOperatedBy = (typeof PRODUCT_OPERATED_BY)[number]

export const PRODUCT_VISIBILITIES = ['public', 'internal'] as const
export type ProductVisibility = (typeof PRODUCT_VISIBILITIES)[number]

export const PRODUCT_LIFECYCLES = ['draft', 'published'] as const
export type ProductLifecycle = (typeof PRODUCT_LIFECYCLES)[number]

export const PRODUCT_TYPES = ['community', 'customised'] as const
export type ProductType = (typeof PRODUCT_TYPES)[number]

export const PRODUCT_DEPARTURE_MODES = ['fixed_dates', 'on_request'] as const
export type ProductDepartureMode = (typeof PRODUCT_DEPARTURE_MODES)[number]

export const OPERATED_BY_LABELS: Record<ProductOperatedBy, string> = {
  in_house: 'In-House (Curiomiles)',
  partner: 'Partner',
  dmc: 'DMC',
}

export const VISIBILITY_LABELS: Record<ProductVisibility, string> = {
  public: 'Public',
  internal: 'Internal',
}

export const LIFECYCLE_LABELS: Record<ProductLifecycle, string> = {
  draft: 'Draft',
  published: 'Published',
}

export const PRODUCT_TYPE_LABELS: Record<ProductType, string> = {
  community: 'Community',
  customised: 'Customised',
}

export const DEPARTURE_MODE_LABELS: Record<ProductDepartureMode, string> = {
  fixed_dates: 'Fixed Dates',
  on_request: 'On Request',
}

export const PRODUCT_TYPE_DEPARTURE_MODE: Record<ProductType, ProductDepartureMode> = {
  community: 'fixed_dates',
  customised: 'on_request',
}

export const OPERATED_BY_OPTIONS: Array<{ value: ProductOperatedBy; label: string }> = [
  { value: 'in_house', label: OPERATED_BY_LABELS.in_house },
  { value: 'partner', label: OPERATED_BY_LABELS.partner },
  { value: 'dmc', label: OPERATED_BY_LABELS.dmc },
]

export const VISIBILITY_OPTIONS: Array<{ value: ProductVisibility; label: string }> = [
  { value: 'public', label: VISIBILITY_LABELS.public },
  { value: 'internal', label: VISIBILITY_LABELS.internal },
]

export const PRODUCT_TYPE_OPTIONS: Array<{ value: ProductType; label: string }> = [
  { value: 'community', label: PRODUCT_TYPE_LABELS.community },
  { value: 'customised', label: PRODUCT_TYPE_LABELS.customised },
]

export const PRODUCT_ITINERARY_START_END_TYPES = [
  'starts_day_1',
  'starts_day_1_end_day',
  'overnight_start_end_day',
  'overnight_start',
] as const
export type ProductItineraryStartEndType =
  (typeof PRODUCT_ITINERARY_START_END_TYPES)[number]

export const PRODUCT_ITINERARY_START_END_OPTIONS: Array<{
  value: ProductItineraryStartEndType
  label: string
}> = [
  { value: 'starts_day_1', label: 'Starts on Day 1' },
  { value: 'starts_day_1_end_day', label: 'Starts on Day 1, with an end day' },
  {
    value: 'overnight_start_end_day',
    label: 'Starts with an overnight journey, with an end day',
  },
  { value: 'overnight_start', label: 'Starts with an overnight journey' },
]

export const PRODUCT_TRANSFER_MODES = [
  'airways',
  'waterways',
  'railways',
  'roadways',
] as const
export type ProductTransferMode = (typeof PRODUCT_TRANSFER_MODES)[number]

export const PRODUCT_TRANSFER_MODE_OPTIONS: Array<{
  value: ProductTransferMode
  label: string
}> = [
  { value: 'airways', label: 'Airways' },
  { value: 'waterways', label: 'Waterways' },
  { value: 'railways', label: 'Railways' },
  { value: 'roadways', label: 'Roadways' },
]

export const PRODUCT_MEAL_TYPES = ['breakfast', 'lunch', 'dinner'] as const
export type ProductMealType = (typeof PRODUCT_MEAL_TYPES)[number]

export const PRODUCT_MEAL_OPTIONS: Array<{ value: ProductMealType; label: string }> = [
  { value: 'breakfast', label: 'Breakfast' },
  { value: 'lunch', label: 'Lunch' },
  { value: 'dinner', label: 'Dinner' },
]

export type ProductItineraryDayKind = 'start' | 'day' | 'end'

export interface ProductItineraryStayItem {
  type: 'stay'
  stayId: string
  name: string
  destination: string
  location: string
  starRating: number
  typeName: string
}

export interface ProductItineraryTransferItem {
  type: 'transfer'
  startDestinationId: string
  startDestinationName: string
  startName: string
  endDestinationId: string
  endDestinationName: string
  endName: string
  mode: ProductTransferMode
}

export interface ProductItineraryActivityItem {
  type: 'activity'
  activityId: string
  leisure: boolean
  name: string
  destination: string
  categoryName: string
  durationMinutes: number
}

export interface ProductItineraryNoteItem {
  type: 'note'
  note: string
}

export interface ProductItineraryMealsItem {
  type: 'meals'
  meals: ProductMealType[]
}

export type ProductItineraryItem =
  | ProductItineraryStayItem
  | ProductItineraryTransferItem
  | ProductItineraryActivityItem
  | ProductItineraryNoteItem
  | ProductItineraryMealsItem

export interface ProductItineraryTierContent {
  items: ProductItineraryItem[]
}

export interface ProductItineraryDay {
  key: string
  kind: ProductItineraryDayKind
  dayNumber: number | null
  title: string
  overnightDestinationId: string | null
  overnightDestinationName: string | null
  description: string
  tiers: Record<ProductPackageTier, ProductItineraryTierContent>
}

export interface ProductItinerary {
  startEndType: ProductItineraryStartEndType
  days: ProductItineraryDay[]
}

export type ProductItineraryItemPayload =
  | { type: 'stay'; stayId: string }
  | {
      type: 'transfer'
      startDestinationId: string
      startName: string
      endDestinationId: string
      endName: string
      mode: ProductTransferMode
    }
  | { type: 'activity'; activityId: string; leisure: boolean }
  | { type: 'note'; note: string }
  | { type: 'meals'; meals: ProductMealType[] }

export interface ProductItineraryTierPayload {
  items: ProductItineraryItemPayload[]
}

export interface ProductItineraryDayPayload {
  kind: ProductItineraryDayKind
  dayNumber: number | null
  title: string
  overnightDestinationId: string | null
  description: string
  tiers: Record<ProductPackageTier, ProductItineraryTierPayload>
}

export interface ProductItineraryPayload {
  startEndType: ProductItineraryStartEndType
  days: ProductItineraryDayPayload[]
}

export function itineraryTimelinePreview(
  type: ProductItineraryStartEndType,
  regularDays: number,
): string {
  const count = Math.max(1, regularDays)
  const dayTokens =
    count <= 4
      ? Array.from({ length: count }, (_, index) => `Day ${index + 1}`)
      : ['Day 1', 'Day 2', '…', `Day ${count}`]
  const parts: string[] = []
  if (type === 'overnight_start' || type === 'overnight_start_end_day') {
    parts.push('Start Day')
  }
  parts.push(...dayTokens)
  if (type === 'starts_day_1_end_day' || type === 'overnight_start_end_day') {
    parts.push('End Day')
  }
  return parts.join(' → ')
}

export interface ProductSpecialNote {
  heading: string
  summary: string
}

export interface ProductInclusionContent {
  items: string[]
  specialNotes: ProductSpecialNote[]
}

export interface ProductInclusionSection {
  sameForAll: boolean
  tiers: Record<ProductPackageTier, ProductInclusionContent>
}

export interface ProductFaqItem {
  question: string
  answer: string
}

export interface ProductFaqSection {
  sameForAll: boolean
  tiers: Record<ProductPackageTier, ProductFaqItem[]>
}

export interface ProductInclusionExclusionFaq {
  inclusions: ProductInclusionSection
  exclusions: ProductInclusionSection
  faqs: ProductFaqSection
}

export type ProductInclusionExclusionFaqPayload = ProductInclusionExclusionFaq

export interface ProductOption {
  id: string
  name: string
  sortOrder: number
}

export interface ProductOptionRef {
  id: string
  name: string
}

export interface ProductDestinationRef {
  id: string
  name: string
  isPrimary: boolean
}

export interface ProductActivityRating {
  categoryId: string
  categoryName: string
  stars: number
}

export const PRODUCT_MEDIA_COVER_TYPES = ['single_image', 'image_carousel', 'video'] as const
export type ProductMediaCoverType = (typeof PRODUCT_MEDIA_COVER_TYPES)[number]

export const PRODUCT_MEDIA_VIEWPORT_KEYS = ['desktop', 'mobile'] as const
export type ProductMediaViewportKey = (typeof PRODUCT_MEDIA_VIEWPORT_KEYS)[number]

export const PRODUCT_MEDIA_MAX_IMAGES = 30
export const PRODUCT_MEDIA_MAX_CAROUSEL_IMAGES = 10

export const PRODUCT_MEDIA_COVER_LABELS: Record<ProductMediaCoverType, string> = {
  single_image: 'Single image cover',
  image_carousel: 'Image carousel cover',
  video: 'Single video cover',
}

export interface ProductMediaAsset {
  id: string
  url: string
  mediaType: 'image' | 'video'
  mimeType: string
  title: string
  alt: string
  width: number | null
  height: number | null
  durationSeconds: number | null
}

export interface ProductMediaCover {
  type: ProductMediaCoverType
  mediaIds: string[]
  items: ProductMediaAsset[]
}

export interface ProductMediaViewport {
  items: ProductMediaAsset[]
  cover: ProductMediaCover | null
}

export interface ProductMedia {
  desktop: ProductMediaViewport
  mobile: ProductMediaViewport
}

export interface ProductMediaCoverPayload {
  type: ProductMediaCoverType
  mediaIds: string[]
}

export interface ProductMediaViewportPayload {
  items: string[]
  cover: ProductMediaCoverPayload | null
}

export interface ProductMediaCoverForm {
  type: ProductMediaCoverType
  mediaIds: string[]
  assets: ProductMediaAsset[]
}

export interface ProductMediaViewportForm {
  items: ProductMediaAsset[]
  cover: ProductMediaCoverForm | null
}

export interface ProductMediaForm {
  desktop: ProductMediaViewportForm
  mobile: ProductMediaViewportForm
}

export interface ProductMediaPayload {
  desktop: ProductMediaViewportPayload
  mobile: ProductMediaViewportPayload
}

export function selectedProductPackageTiers(
  product: Pick<Product, 'packages'> | null | undefined,
): ProductPackageTier[] {
  const selected = new Set((product?.packages ?? []).map((pkg) => pkg.tier))
  return PRODUCT_PACKAGE_TIERS.filter((tier) => selected.has(tier))
}

export type ProductPublishingCheckStep = 1 | 2 | 3 | 4 | 5

export interface ProductPublishingCheck {
  key: string
  label: string
  step: ProductPublishingCheckStep
  passed: boolean
  message: string
}

export interface ProductPublishingChecklist {
  ready: boolean
  passed: number
  total: number
  checks: ProductPublishingCheck[]
}

export interface Product {
  id: string
  title: string
  slug: string
  tripUrl: string
  operatedBy: ProductOperatedBy
  dmcName: string
  productLink: string
  visibility: ProductVisibility
  lifecycle: ProductLifecycle
  productCode: string
  productType: ProductType
  departureMode: ProductDepartureMode
  destinationIds: string[]
  destinations: ProductDestinationRef[]
  primaryDestinationId: string
  startPoint: string
  endPoint: string
  minAge: number
  maxAge: number
  minGroupSize: number
  maxGroupSize: number
  womenOnly: boolean
  eventActivityId: string | null
  eventActivityName: string | null
  audienceIds: string[]
  audiences: ProductOptionRef[]
  themeIds: string[]
  themes: ProductOptionRef[]
  metaTitle: string
  metaDescription: string
  vibeTitle: string
  packages: ProductPackage[]
  itinerary: ProductItinerary | null
  inclusionExclusionFaq: ProductInclusionExclusionFaq | null
  media: ProductMedia | null
  activityRatings: ProductActivityRating[]
  createdBy: string
  updatedBy: string
  publishedBy: string | null
  publishedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface ProductActivityRatingInput {
  categoryId: string
  stars: number
}

export interface ProductPayload {
  title: string
  slug: string
  operatedBy: ProductOperatedBy
  dmcName: string
  productLink: string
  visibility: ProductVisibility
  productCode: string
  productType: ProductType
  destinationIds: string[]
  primaryDestinationId: string
  startPoint: string
  endPoint: string
  minAge: number
  maxAge: number
  minGroupSize: number
  maxGroupSize: number
  womenOnly: boolean
  eventActivityId: string | null
  audienceIds: string[]
  themeIds: string[]
  metaTitle: string
  metaDescription: string
  vibeTitle: string
  activityRatings: ProductActivityRatingInput[]
}

export interface ProductListMeta {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface ProductListParams {
  page?: number
  limit?: number
  q?: string
  lifecycle?: ProductLifecycle
  visibility?: ProductVisibility
  operatedBy?: ProductOperatedBy
  productType?: ProductType
  departureMode?: ProductDepartureMode
  destinationId?: string
  audienceId?: string
  themeId?: string
}

export function slugifyTitle(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

export function productUrlLabel(slug: string): string {
  return `${PRODUCT_URL_PREFIX}${slug || 'your-product-slug'}`
}

export function formatProductDate(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}
