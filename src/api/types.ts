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

export interface FreshLead {
  id: string
  leadInfo: LeadInfo
  leadSource: LeadSource
  leadUtmSource: LeadUtmSource
  status: 'fresh'
  createdAt: string
  updatedAt: string
}

export type OpportunityStage = 'new' | 'qualified' | 'proposal' | 'won' | 'lost'

export interface Opportunity {
  id: string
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
