export interface GeoNamedRef {
  id: string
  name: string
}

export interface GeoPlaceSummary {
  id: string
  geonameId: number | null
  name: string
  featureClass: string
  featureCode: string
  featureClassName: string
  featureCodeName: string
  countryCode: string
  countryName: string
  admin1Code: string
  admin1Name: string
  admin2Code: string
  admin2Name: string
  latitude: number
  longitude: number
  elevation: number | null
  population: number
  timezone: string
  dataSource: string
  verificationStatus: string
}

export interface GeoPlaceSearchItem extends GeoPlaceSummary {
  score: number
  matchedName: string | null
}

export interface GeoPlaceNearby extends GeoPlaceSummary {
  distanceKm: number
}

export interface GeoPlaceName {
  id: string
  name: string
  normalizedName: string
  languageCode: string
  isPreferred: boolean
  isShort: boolean
  isColloquial: boolean
  isHistoric: boolean
}

export interface GeoPlaceRelation {
  id: string
  relationType: string
  direction: 'parent' | 'child' | 'related'
  place: GeoPlaceSummary
}

export interface GeoAncestor {
  id: string
  type: 'country' | 'place'
  name: string
  code?: string
  featureClass?: string
  featureCode?: string
  admin1Code?: string
  admin2Code?: string
}

export interface GeoPlaceDetail extends GeoPlaceSummary {
  asciiName: string
  admin3Code: string
  admin4Code: string
  featureDescription: string
  sourceFile: string
  modificationDate: string | null
  importJobId: string | null
  createdBy: string | null
  names: GeoPlaceName[]
  totalAlternateNames: number
  relations: GeoPlaceRelation[]
  ancestors: GeoAncestor[]
}

export interface GeoListMeta {
  page: number
  limit: number
  total: number
  totalPages: number
  fuzzy?: boolean
}

export interface Country {
  id: string
  code: string
  iso3: string
  isoNumeric: string
  name: string
  capital: string
  continent: string
  currencyCode: string
  currencyName: string
  phoneCode: string
  population: number
  areaSqKm: number
  languages: string[]
  languageNames: string[]
  neighbours: string[]
  timezones: string[]
  geonameId: number | null
}

export interface GeoFeatureClass {
  id: string
  code: string
  name: string
  description: string
}

export interface GeoFeatureCode {
  id: string
  classCode: string
  code: string
  fullCode: string
  name: string
  description: string
}

export interface GeoSearchFilters {
  q?: string
  featureClass?: string
  featureCode?: string
  countryCode?: string
  admin1Code?: string
  admin2Code?: string
  dataSource?: string
  verificationStatus?: string
  categoryId?: string
}

export interface GeoSearchParams extends GeoSearchFilters {
  page?: number
  limit?: number
}

export interface DestinationCategory {
  id: string
  name: string
  parentId: string | null
  parentName: string | null
  description: string
  isActive: boolean
  sortOrder: number
  createdAt: string
  updatedAt: string
}

export type DestinationStatus =
  'draft' | 'pending_review' | 'verified' | 'published' | 'archived'

export type DestinationSourceType = 'geonames' | 'internal' | 'external'

export interface Destination {
  id: string
  name: string
  shortDescription: string
  fullDescription: string
  categoryId: string
  subcategoryId: string
  category: GeoNamedRef | null
  subcategory: GeoNamedRef | null
  tags: string[]
  countryCode: string
  countryName: string
  admin1Code: string
  admin1Name: string
  admin2Code: string
  admin2Name: string
  cityName: string
  latitude: number
  longitude: number
  address: string
  geoPlaceId: string | null
  geoPlace: GeoPlaceSummary | null
  sourceType: DestinationSourceType
  externalReference: string
  images: Array<{ url: string; alt: string }>
  highlights: string[]
  bestTimeToVisit: string
  notes: string
  status: DestinationStatus
  verificationStatus: 'unverified' | 'pending' | 'verified'
  publicationStatus: 'draft' | 'published' | 'archived'
  creator: { id: string; name: string; email: string } | null
  createdBy: string
  verifiedBy: string | null
  verifiedAt: string | null
  publishedBy: string | null
  publishedAt: string | null
  archivedBy: string | null
  archivedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface DestinationPayload {
  name: string
  shortDescription?: string
  fullDescription?: string
  categoryId: string
  subcategoryId?: string
  tags?: string[]
  countryCode: string
  admin1Code?: string
  admin1Name?: string
  admin2Code?: string
  admin2Name?: string
  cityName?: string
  latitude: number
  longitude: number
  address?: string
  geoPlaceId?: string | null
  sourceType?: DestinationSourceType
  externalReference?: string
  images?: Array<{ url: string; alt?: string }>
  highlights?: string[]
  bestTimeToVisit?: string
  notes?: string
  status?: 'draft' | 'pending_review'
}

export interface DestinationListMeta {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface DestinationListParams {
  page?: number
  limit?: number
  q?: string
  categoryId?: string
  subcategoryId?: string
  countryCode?: string
  status?: DestinationStatus
  verificationStatus?: 'unverified' | 'pending' | 'verified'
  publicationStatus?: 'draft' | 'published' | 'archived'
  createdBy?: string
}

export interface DestinationOverview {
  stats: {
    totalPlaces: number
    totalCountries: number
    totalStates: number
    totalCitiesAndVillages: number
    totalNaturalFeatures: number
    totalCuratedDestinations: number
    pendingDestinationReviews: number
    totalImportedRecords: number
    failedImportJobs: number
    totalAlternateNames: number
    totalInternalPlaces: number
  }
  recentActivity: Array<{
    id: string
    action: string
    entityType: string
    entityId: string
    summary: string
    actorId: string | null
    createdAt: string
  }>
  recentImports: Array<{
    id: string
    source: string
    countryCode: string
    status: string
    dryRun: boolean
    totalRecords: number
    processedRecords: number
    insertedRecords: number
    updatedRecords: number
    skippedRecords: number
    failedRecords: number
    startTime: string | null
    completionTime: string | null
    createdAt: string
  }>
  catalog: {
    featureClasses: Array<{ code: string; name: string }>
  }
}

export interface ImportErrorEntry {
  stage: string
  file?: string
  line?: number
  geonameId?: number | null
  message: string
  createdAt: string
}

export type ImportJobStatus =
  'queued' | 'running' | 'completed' | 'completed_with_errors' | 'failed'

export interface ImportJob {
  id: string
  source: string
  countryCode: string
  dryRun: boolean
  status: ImportJobStatus
  stage: string
  totalRecords: number
  processedRecords: number
  insertedRecords: number
  updatedRecords: number
  skippedRecords: number
  failedRecords: number
  stageTotalRecords: number
  stageProcessedRecords: number
  startTime: string | null
  completionTime: string | null
  errorLog: ImportErrorEntry[]
  retryOf: string | null
  createdBy: string | null
  createdAt: string
  updatedAt: string
}

export interface ImportJobListMeta {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface GeoImportValidationFile {
  name: string
  required: boolean
  exists: boolean
  recordCount?: number
  message?: string
}

export interface GeoImportValidationReport {
  countryCode: string
  dataDir: string
  valid: boolean
  files: GeoImportValidationFile[]
  issues: string[]
  warnings: string[]
}

export const DESTINATION_STATUS_LABELS: Record<DestinationStatus, string> = {
  draft: 'Draft',
  pending_review: 'Pending review',
  verified: 'Verified',
  published: 'Published',
  archived: 'Archived',
}

export const IMPORT_STATUS_LABELS: Record<ImportJobStatus, string> = {
  queued: 'Queued',
  running: 'Running',
  completed: 'Completed',
  completed_with_errors: 'Completed with errors',
  failed: 'Failed',
}

export const VERIFICATION_STATUS_LABELS: Record<string, string> = {
  unverified: 'Unverified',
  pending: 'Pending',
  verified: 'Verified',
}

export const PUBLICATION_STATUS_LABELS: Record<string, string> = {
  draft: 'Draft',
  published: 'Published',
  archived: 'Archived',
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat().format(value)
}

export function hasValue(value: string | number | null | undefined): boolean {
  if (value === null || value === undefined) return false
  if (typeof value === 'string') return value.trim().length > 0
  return true
}
