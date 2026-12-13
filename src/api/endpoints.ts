import { apiRequest } from './client'
import type {
  AuthProfile,
  AuthSession,
  AddLeadActivityInput,
  AddLeadBookingInput,
  AddLeadNoteInput,
  City,
  CityDetail,
  CityListParams,
  Country,
  CreateCityInput,
  CreateDepartmentInput,
  CreateDesignationInput,
  CreateGroupInput,
  CreateOpportunityInput,
  CreateRoleInput,
  CreateServiceInventoryInput,
  CreateTripInput,
  CreateUserInput,
  Department,
  DepartmentListParams,
  CrmAssignee,
  Designation,
  DesignationListParams,
  FreshLead,
  FreshLeadListParams,
  GroupListParams,
  InternalGroup,
  InternalRole,
  InternalUser,
  InternalUserDetail,
  LeadUtmOptions,
  Opportunity,
  Paginated,
  PermissionCatalogItem,
  Region,
  RoleListParams,
  SalesPerformance,
  ServiceInventory,
  ServiceInventoryDestinationOption,
  ServiceInventoryListParams,
  Trip,
  CreateTripBatchInput,
  TripBatch,
  TripCosting,
  TripCostingLineInput,
  TripListParams,
  UpdateTripBatchInput,
  UpdateCityInput,
  UpdateDepartmentInput,
  UpdateDesignationInput,
  UpdateFreshLeadInput,
  UpdateGroupInput,
  UpdateRoleInput,
  UpdateServiceInventoryInput,
  UpdateTripInput,
  UpdateUserInput,
  UserListParams,
} from './types'

interface DataEnvelope<T> {
  data: T
}

async function getData<T>(path: string): Promise<T> {
  const response = await apiRequest<DataEnvelope<T>>(path)
  return response.data
}

// Authentication -----------------------------------------------------------

export async function loginWithGoogle(idToken: string): Promise<AuthSession> {
  const response = await apiRequest<DataEnvelope<AuthSession>>('/internal/auth/google', {
    method: 'POST',
    auth: false,
    body: { idToken },
  })
  return response.data
}

export async function loginWithPassword(
  email: string,
  password: string,
): Promise<AuthSession> {
  const response = await apiRequest<DataEnvelope<AuthSession>>('/internal/auth/login', {
    method: 'POST',
    auth: false,
    body: { email, password },
  })
  return response.data
}

export async function getCurrentProfile(): Promise<AuthProfile> {
  return getData<AuthProfile>('/internal/auth/me')
}

export async function changeOwnPassword(
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  await apiRequest<void>('/internal/auth/change-password', {
    method: 'POST',
    body: { currentPassword, newPassword },
  })
}

// Internal users -----------------------------------------------------------

export function listInternalUsers(params: UserListParams): Promise<Paginated<InternalUser>> {
  return apiRequest('/internal/users', {
    query: {
      q: params.q,
      department: params.department,
      designation: params.designation,
      role: params.role,
      group: params.group,
      status: params.status,
      page: params.page,
      limit: params.limit,
    },
  })
}

export async function getInternalUser(id: string): Promise<InternalUserDetail> {
  return getData<InternalUserDetail>(`/internal/users/${id}`)
}

export async function createInternalUser(
  input: CreateUserInput,
): Promise<InternalUserDetail> {
  const response = await apiRequest<DataEnvelope<InternalUserDetail>>('/internal/users', {
    method: 'POST',
    body: input,
  })
  return response.data
}

export async function updateInternalUser(
  id: string,
  input: UpdateUserInput,
): Promise<InternalUserDetail> {
  const response = await apiRequest<DataEnvelope<InternalUserDetail>>(
    `/internal/users/${id}`,
    { method: 'PATCH', body: input },
  )
  return response.data
}

export async function resetInternalUserPassword(
  id: string,
  newPassword: string,
): Promise<void> {
  await apiRequest<void>(`/internal/users/${id}/reset-password`, {
    method: 'POST',
    body: { newPassword },
  })
}

export async function deactivateInternalUser(id: string): Promise<void> {
  await apiRequest<void>(`/internal/users/${id}`, { method: 'DELETE' })
}

// Departments --------------------------------------------------------------

export function listDepartments(
  params: DepartmentListParams,
): Promise<Paginated<Department>> {
  return apiRequest('/internal/departments', {
    query: {
      q: params.q,
      status: params.status,
      page: params.page,
      limit: params.limit,
    },
  })
}

export async function createDepartment(input: CreateDepartmentInput): Promise<Department> {
  const response = await apiRequest<DataEnvelope<Department>>('/internal/departments', {
    method: 'POST',
    body: input,
  })
  return response.data
}

export async function updateDepartment(
  id: string,
  input: UpdateDepartmentInput,
): Promise<Department> {
  const response = await apiRequest<DataEnvelope<Department>>(
    `/internal/departments/${id}`,
    { method: 'PATCH', body: input },
  )
  return response.data
}

export async function deactivateDepartment(id: string): Promise<void> {
  await apiRequest<void>(`/internal/departments/${id}`, { method: 'DELETE' })
}

export async function listAllDepartments(): Promise<Department[]> {
  return collectAll((page) => listDepartments({ page, limit: 100 }))
}

// Designations -------------------------------------------------------------

export function listDesignations(
  params: DesignationListParams,
): Promise<Paginated<Designation>> {
  return apiRequest('/internal/designations', {
    query: {
      q: params.q,
      status: params.status,
      page: params.page,
      limit: params.limit,
    },
  })
}

export async function createDesignation(
  input: CreateDesignationInput,
): Promise<Designation> {
  const response = await apiRequest<DataEnvelope<Designation>>('/internal/designations', {
    method: 'POST',
    body: input,
  })
  return response.data
}

export async function updateDesignation(
  id: string,
  input: UpdateDesignationInput,
): Promise<Designation> {
  const response = await apiRequest<DataEnvelope<Designation>>(
    `/internal/designations/${id}`,
    { method: 'PATCH', body: input },
  )
  return response.data
}

export async function deactivateDesignation(id: string): Promise<void> {
  await apiRequest<void>(`/internal/designations/${id}`, { method: 'DELETE' })
}

export async function listAllDesignations(): Promise<Designation[]> {
  return collectAll((page) => listDesignations({ page, limit: 100 }))
}

// Roles and permissions ----------------------------------------------------

export function listInternalRoles(
  params: RoleListParams,
): Promise<Paginated<InternalRole>> {
  return apiRequest('/internal/roles', {
    query: {
      q: params.q,
      status: params.status,
      page: params.page,
      limit: params.limit,
    },
  })
}

export async function createInternalRole(
  input: CreateRoleInput,
): Promise<InternalRole> {
  const response = await apiRequest<DataEnvelope<InternalRole>>('/internal/roles', {
    method: 'POST',
    body: input,
  })
  return response.data
}

export async function updateInternalRole(
  id: string,
  input: UpdateRoleInput,
): Promise<InternalRole> {
  const response = await apiRequest<DataEnvelope<InternalRole>>(`/internal/roles/${id}`, {
    method: 'PATCH',
    body: input,
  })
  return response.data
}

export async function deactivateInternalRole(id: string): Promise<void> {
  await apiRequest<void>(`/internal/roles/${id}`, { method: 'DELETE' })
}

export async function listPermissionCatalog(): Promise<PermissionCatalogItem[]> {
  const response = await apiRequest<DataEnvelope<PermissionCatalogItem[]>>(
    '/internal/permissions',
  )
  return response.data
}

export async function listAllRoles(): Promise<InternalRole[]> {
  return collectAll((page) => listInternalRoles({ page, limit: 100 }))
}

// Groups -------------------------------------------------------------------

export function listInternalGroups(
  params: GroupListParams,
): Promise<Paginated<InternalGroup>> {
  return apiRequest('/internal/groups', {
    query: {
      q: params.q,
      status: params.status,
      page: params.page,
      limit: params.limit,
    },
  })
}

export async function createInternalGroup(
  input: CreateGroupInput,
): Promise<InternalGroup> {
  const response = await apiRequest<DataEnvelope<InternalGroup>>('/internal/groups', {
    method: 'POST',
    body: input,
  })
  return response.data
}

export async function updateInternalGroup(
  id: string,
  input: UpdateGroupInput,
): Promise<InternalGroup> {
  const response = await apiRequest<DataEnvelope<InternalGroup>>(`/internal/groups/${id}`, {
    method: 'PATCH',
    body: input,
  })
  return response.data
}

export async function deactivateInternalGroup(id: string): Promise<void> {
  await apiRequest<void>(`/internal/groups/${id}`, { method: 'DELETE' })
}

export async function listAllGroups(): Promise<InternalGroup[]> {
  return collectAll((page) => listInternalGroups({ page, limit: 100 }))
}

// CRM ----------------------------------------------------------------------

export function listFreshLeads(
  params: FreshLeadListParams,
): Promise<Paginated<FreshLead>> {
  return apiRequest('/internal/crm/leads', {
    query: {
      q: params.q,
      from: params.from,
      to: params.to,
      status: params.status,
      isHot: params.isHot,
      assignedTo: params.assignedTo,
      ...params.utm,
      page: params.page,
      limit: params.limit,
    },
  })
}

export async function listLeadUtmOptions(): Promise<LeadUtmOptions> {
  return getData<LeadUtmOptions>('/internal/crm/leads/utm-options')
}

export async function getFreshLead(id: string): Promise<FreshLead> {
  return getData<FreshLead>(`/internal/crm/leads/${id}`)
}

export async function updateFreshLead(
  id: string,
  input: UpdateFreshLeadInput,
): Promise<FreshLead> {
  const response = await apiRequest<DataEnvelope<FreshLead>>(`/internal/crm/leads/${id}`, {
    method: 'PATCH',
    body: input,
  })
  return response.data
}

export async function addLeadActivity(
  leadId: string,
  input: AddLeadActivityInput,
): Promise<FreshLead> {
  const response = await apiRequest<DataEnvelope<FreshLead>>(
    `/internal/crm/leads/${leadId}/activities`,
    { method: 'POST', body: input },
  )
  return response.data
}

export async function addLeadNote(
  leadId: string,
  input: AddLeadNoteInput,
): Promise<FreshLead> {
  const response = await apiRequest<DataEnvelope<FreshLead>>(
    `/internal/crm/leads/${leadId}/notes`,
    { method: 'POST', body: input },
  )
  return response.data
}

export async function addLeadBooking(
  leadId: string,
  input: AddLeadBookingInput,
): Promise<FreshLead> {
  const response = await apiRequest<DataEnvelope<FreshLead>>(
    `/internal/crm/leads/${leadId}/bookings`,
    { method: 'POST', body: input },
  )
  return response.data
}

export async function listCrmAssignees(): Promise<CrmAssignee[]> {
  const response = await apiRequest<DataEnvelope<CrmAssignee[]>>('/internal/crm/assignees')
  return response.data
}

export async function getSalesPerformance(): Promise<SalesPerformance> {
  return getData<SalesPerformance>('/internal/crm/sales-performance')
}

export function listOpportunities(params: {
  page?: number
  limit?: number
}): Promise<Paginated<Opportunity>> {
  return apiRequest('/internal/crm/opportunities', {
    query: { page: params.page, limit: params.limit },
  })
}

export async function createOpportunity(
  input: CreateOpportunityInput,
): Promise<Opportunity> {
  const response = await apiRequest<DataEnvelope<Opportunity>>(
    '/internal/crm/opportunities',
    { method: 'POST', body: input },
  )
  return response.data
}

// Trips --------------------------------------------------------------------

export function listTrips(params: TripListParams): Promise<Paginated<Trip>> {
  return apiRequest('/internal/trips', {
    query: {
      q: params.q,
      lifecycle: params.lifecycle,
      visibility: params.visibility,
      page: params.page,
      limit: params.limit,
    },
  })
}

export async function getTrip(productId: string): Promise<Trip> {
  return getData<Trip>(`/internal/trips/${productId}`)
}

export async function createTrip(input: CreateTripInput): Promise<Trip> {
  const response = await apiRequest<DataEnvelope<Trip>>('/internal/trips', {
    method: 'POST',
    body: input,
  })
  return response.data
}

export async function updateTrip(productId: string, input: UpdateTripInput): Promise<Trip> {
  const response = await apiRequest<DataEnvelope<Trip>>(`/internal/trips/${productId}`, {
    method: 'PATCH',
    body: input,
  })
  return response.data
}

// Departures & costing ----------------------------------------------------

export function getTripCosting(tripId: string): Promise<TripCosting> {
  return getData<TripCosting>(`/internal/trips/${tripId}/costing`)
}

export async function updateTripCosting(
  tripId: string,
  lines: TripCostingLineInput[],
): Promise<TripCosting> {
  const response = await apiRequest<DataEnvelope<TripCosting>>(
    `/internal/trips/${tripId}/costing`,
    { method: 'PUT', body: { lines } },
  )
  return response.data
}

export function listTripBatches(tripId: string): Promise<TripBatch[]> {
  return getData<TripBatch[]>(`/internal/trips/${tripId}/departures`)
}

export async function createTripBatch(
  tripId: string,
  input: CreateTripBatchInput,
): Promise<TripBatch> {
  const response = await apiRequest<DataEnvelope<TripBatch>>(
    `/internal/trips/${tripId}/departures`,
    { method: 'POST', body: input },
  )
  return response.data
}

export async function updateTripBatch(
  tripId: string,
  batchId: string,
  input: UpdateTripBatchInput,
): Promise<TripBatch> {
  const response = await apiRequest<DataEnvelope<TripBatch>>(
    `/internal/trips/${tripId}/departures/${batchId}`,
    { method: 'PATCH', body: input },
  )
  return response.data
}

export async function deleteTripBatch(tripId: string, batchId: string): Promise<void> {
  await apiRequest(`/internal/trips/${tripId}/departures/${batchId}`, {
    method: 'DELETE',
  })
}

export async function replicateTripCosting(tripId: string): Promise<TripBatch[]> {
  const response = await apiRequest<DataEnvelope<TripBatch[]>>(
    `/internal/trips/${tripId}/departures/replicate-costing`,
    { method: 'POST' },
  )
  return response.data
}

// Service inventory --------------------------------------------------------

export function listServiceInventory(
  params: ServiceInventoryListParams,
): Promise<Paginated<ServiceInventory>> {
  return apiRequest('/internal/service-inventory', {
    query: {
      q: params.q,
      type: params.type,
      status: params.status,
      destinationId: params.destinationId,
      propertyType: params.propertyType,
      vehicleType: params.vehicleType,
      activityCategory: params.activityCategory,
      media: params.media,
      page: params.page,
      limit: params.limit,
    },
  })
}

export function listServiceInventoryDestinations(): Promise<ServiceInventoryDestinationOption[]> {
  return getData<ServiceInventoryDestinationOption[]>(
    '/internal/service-inventory/destinations',
  )
}

export async function getServiceInventoryItem(id: string): Promise<ServiceInventory> {
  return getData<ServiceInventory>(`/internal/service-inventory/${id}`)
}

export async function createServiceInventoryItem(
  input: CreateServiceInventoryInput,
): Promise<ServiceInventory> {
  const response = await apiRequest<DataEnvelope<ServiceInventory>>(
    '/internal/service-inventory',
    { method: 'POST', body: input },
  )
  return response.data
}

export async function updateServiceInventoryItem(
  id: string,
  input: UpdateServiceInventoryInput,
): Promise<ServiceInventory> {
  const response = await apiRequest<DataEnvelope<ServiceInventory>>(
    `/internal/service-inventory/${id}`,
    { method: 'PATCH', body: input },
  )
  return response.data
}

// Reference data -----------------------------------------------------------

export function listRegions(params: {
  type?: Region['type']
  q?: string
  page?: number
  limit?: number
}): Promise<Paginated<Region>> {
  return apiRequest('/regions', {
    query: { type: params.type, q: params.q, page: params.page, limit: params.limit },
  })
}

export function listCountries(params: {
  q?: string
  page?: number
  limit?: number
}): Promise<Paginated<Country>> {
  return apiRequest('/countries', {
    query: { q: params.q, page: params.page, limit: params.limit },
  })
}

export function listCities(params: CityListParams): Promise<Paginated<City>> {
  return apiRequest('/cities', {
    query: {
      country: params.country,
      region: params.region,
      subregion: params.subregion,
      admin1: params.admin1,
      q: params.q,
      page: params.page,
      limit: params.limit,
    },
  })
}

export async function createCity(input: CreateCityInput): Promise<City> {
  const response = await apiRequest<DataEnvelope<City>>('/cities', {
    method: 'POST',
    body: input,
  })
  return response.data
}

export async function updateCity(id: string, input: UpdateCityInput): Promise<City> {
  const response = await apiRequest<DataEnvelope<City>>(`/cities/${id}`, {
    method: 'PATCH',
    body: input,
  })
  return response.data
}

export async function deleteCity(id: string): Promise<void> {
  await apiRequest<void>(`/cities/${id}`, { method: 'DELETE' })
}

export async function getCountry(id: string): Promise<Country> {
  return getData<Country>(`/countries/${id}`)
}

export async function getCity(id: string): Promise<CityDetail> {
  return getData<CityDetail>(`/cities/${id}`)
}

export async function listAllCountries(): Promise<Country[]> {
  return collectAll((page) => listCountries({ page, limit: 100 }))
}

export async function listAllRegions(params?: {
  type?: Region['type']
}): Promise<Region[]> {
  return collectAll((page) => listRegions({ type: params?.type, page, limit: 100 }))
}

async function collectAll<T>(
  fetchPage: (page: number) => Promise<Paginated<T>>,
): Promise<T[]> {
  const items: T[] = []
  let page = 1

  for (;;) {
    const result = await fetchPage(page)
    items.push(...result.data)

    if (page >= result.meta.totalPages || page >= 20) {
      break
    }
    page += 1
  }

  return items
}
