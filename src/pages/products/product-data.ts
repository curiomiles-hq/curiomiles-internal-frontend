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
