import { zodResolver } from '@hookform/resolvers/zod'
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type UseQueryResult,
} from '@tanstack/react-query'
import {
  ArrowUpRight,
  BriefcaseBusiness,
  ChevronDown,
  Clock,
  Copy,
  Flame,
  Globe2,
  Mail,
  Megaphone,
  Phone,
  Plus,
  RefreshCw,
  RotateCcw,
  Target,
  TrendingUp,
  UsersRound,
} from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { z } from 'zod'

import { errorMessage } from '../api/client'
import {
  createOpportunity,
  listCrmAssignees,
  listFreshLeads,
  listLeadUtmOptions,
  listOpportunities,
} from '../api/endpoints'
import type {
  CreateOpportunityInput,
  CrmAssignee,
  FreshLead,
  LeadStatus,
  LeadUtmField,
  LeadUtmFilters,
  LeadUtmOptions,
  Opportunity,
  OpportunityStage,
  Paginated,
} from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { PERMISSIONS } from '../auth/permissions'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { Field } from '../components/ui/Field'
import { PageHeader } from '../components/ui/PageHeader'
import { Pagination } from '../components/ui/Pagination'
import { SearchInput } from '../components/ui/SearchInput'
import { Spinner } from '../components/ui/Spinner'
import { useToast } from '../components/ui/Toast'
import { useDebouncedValue } from '../hooks/useDebouncedValue'
import {
  AGE_TONES,
  LEAD_STATUS_LABELS,
  LEAD_STATUS_TONES,
  UTM_FIELDS,
  formatValue,
  isHttpUrl,
  type BadgeTone,
} from '../utils/crm'
import { formatDateTime } from '../utils/format'

type CrmTab = 'fresh' | 'opportunity'

const STAGE_LABELS: Record<OpportunityStage, string> = {
  new: 'New',
  qualified: 'Qualified',
  proposal: 'Proposal',
  won: 'Won',
  lost: 'Lost',
}

const STAGE_TONES: Record<OpportunityStage, BadgeTone> = {
  new: 'neutral',
  qualified: 'info',
  proposal: 'warning',
  won: 'success',
  lost: 'danger',
}

const opportunitySchema = z.object({
  name: z.string().trim().min(2, 'Opportunity name must be at least 2 characters.').max(150),
  contactName: z.string().trim().max(150).optional(),
  email: z
    .string()
    .trim()
    .max(254)
    .refine(
      (value) => !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
      'Enter a valid email address.',
    )
    .optional(),
  phoneNumber: z.string().trim().max(40).optional(),
  destination: z.string().trim().max(200).optional(),
  estimatedValue: z
    .string()
    .trim()
    .refine(
      (value) => value === '' || (Number.isFinite(Number(value)) && Number(value) >= 0),
      'Enter a valid non-negative value.',
    )
    .optional(),
  stage: z.enum(['new', 'qualified', 'proposal', 'won', 'lost']),
  notes: z.string().trim().max(5_000).optional(),
})

type OpportunityFormValues = z.infer<typeof opportunitySchema>

type LeadHeatFilter = '' | 'hot' | 'not_hot'

interface LeadFilters {
  search: string
  from: string
  to: string
  status: LeadStatus | ''
  heat: LeadHeatFilter
  assignedTo: string
  utm: LeadUtmFilters
}

const EMPTY_LEAD_FILTERS: LeadFilters = {
  search: '',
  from: '',
  to: '',
  status: '',
  heat: '',
  assignedTo: '',
  utm: {},
}

const LEAD_STATUSES: LeadStatus[] = ['fresh', 'follow_up', 'won', 'lost', 'unassigned']

function toIsoDateTime(value: string): string | undefined {
  if (!value) {
    return undefined
  }
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString()
}

export function CrmPage() {
  const { can } = useAuth()
  const { pushToast } = useToast()
  const queryClient = useQueryClient()
  const canManage = can(PERMISSIONS.CRM_MANAGE)
  const [tab, setTab] = useState<CrmTab>('fresh')
  const [leadPage, setLeadPage] = useState(1)
  const [leadFilters, setLeadFilters] = useState<LeadFilters>(EMPTY_LEAD_FILTERS)
  const [opportunityPage, setOpportunityPage] = useState(1)
  const debouncedLeadSearch = useDebouncedValue(leadFilters.search, 300)
  const leadFrom = toIsoDateTime(leadFilters.from)
  const leadTo = toIsoDateTime(leadFilters.to)
  const invalidDateRange = Boolean(leadFrom && leadTo && leadFrom > leadTo)
  const hasActiveLeadFilters = Boolean(
    leadFilters.search ||
      leadFilters.from ||
      leadFilters.to ||
      leadFilters.status ||
      leadFilters.heat ||
      leadFilters.assignedTo ||
      Object.values(leadFilters.utm).some(Boolean),
  )

  const leadsQuery = useQuery({
    queryKey: [
      'crm',
      'leads',
      leadPage,
      debouncedLeadSearch,
      leadFrom,
      leadTo,
      leadFilters.status,
      leadFilters.heat,
      leadFilters.assignedTo,
      leadFilters.utm,
    ],
    queryFn: () =>
      listFreshLeads({
        q: debouncedLeadSearch || undefined,
        from: leadFrom,
        to: leadTo,
        status: leadFilters.status || undefined,
        isHot:
          leadFilters.heat === '' ? undefined : leadFilters.heat === 'hot',
        assignedTo: leadFilters.assignedTo || undefined,
        utm: leadFilters.utm,
        page: leadPage,
        limit: 20,
      }),
    placeholderData: keepPreviousData,
    enabled: !invalidDateRange,
  })

  const utmOptionsQuery = useQuery({
    queryKey: ['crm', 'lead-utm-options'],
    queryFn: listLeadUtmOptions,
    staleTime: 60_000,
  })

  const assigneesQuery = useQuery({
    queryKey: ['crm', 'assignees'],
    queryFn: listCrmAssignees,
    staleTime: 60_000,
  })

  const opportunitiesQuery = useQuery({
    queryKey: ['crm', 'opportunities', opportunityPage],
    queryFn: () => listOpportunities({ page: opportunityPage, limit: 5 }),
    placeholderData: keepPreviousData,
    enabled: tab === 'opportunity',
  })

  const updateLeadFilters = (patch: Partial<LeadFilters>) => {
    setLeadFilters((current) => ({ ...current, ...patch }))
    setLeadPage(1)
  }

  const updateLeadUtmFilter = (field: LeadUtmField, value: string) => {
    setLeadFilters((current) => ({
      ...current,
      utm: { ...current.utm, [field]: value || undefined },
    }))
    setLeadPage(1)
  }

  const resetLeadFilters = () => {
    setLeadFilters({ ...EMPTY_LEAD_FILTERS })
    setLeadPage(1)
  }

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="CRM"
        title="Customer Relationship Management"
        description="Capture incoming leads from every channel and turn the strongest into opportunities."
      />

      <div className="crm-toolbar">
        <div className="view-switch" aria-label="CRM view">
          <button
            type="button"
            className={`view-switch-btn${tab === 'fresh' ? ' is-active' : ''}`}
            aria-pressed={tab === 'fresh'}
            onClick={() => setTab('fresh')}
          >
            Fresh Leads
            {leadsQuery.data ? (
              <span className="crm-tab-count">{leadsQuery.data.meta.total}</span>
            ) : null}
          </button>
          {canManage ? (
            <button
              type="button"
              className={`view-switch-btn${tab === 'opportunity' ? ' is-active' : ''}`}
              aria-pressed={tab === 'opportunity'}
              onClick={() => setTab('opportunity')}
            >
              Create Opportunity
            </button>
          ) : null}
        </div>
        <p className="crm-intake-hint">
          Lead intake <code>POST /api/v1/crm/leads</code>
        </p>
      </div>

      {tab === 'fresh' ? (
        <FreshLeadsView
          query={leadsQuery}
          page={leadPage}
          onPageChange={setLeadPage}
          canManage={canManage}
          filters={leadFilters}
          assignees={assigneesQuery.data ?? []}
          utmOptions={utmOptionsQuery.data}
          utmOptionsLoading={utmOptionsQuery.isLoading}
          hasActiveFilters={hasActiveLeadFilters}
          invalidDateRange={invalidDateRange}
          onFiltersChange={updateLeadFilters}
          onUtmFilterChange={updateLeadUtmFilter}
          onResetFilters={resetLeadFilters}
        />
      ) : (
        <OpportunityView
          query={opportunitiesQuery}
          page={opportunityPage}
          onPageChange={setOpportunityPage}
          onCreate={async (input) => {
            const created = await createOpportunity(input)
            pushToast(`Opportunity “${created.name}” created.`)
            setTab('opportunity')
            setOpportunityPage(1)
            void queryClient.invalidateQueries({ queryKey: ['crm', 'opportunities'] })
            void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
            return created
          }}
        />
      )}
    </div>
  )
}

function FreshLeadsView({
  query,
  page,
  onPageChange,
  canManage,
  filters,
  assignees,
  utmOptions,
  utmOptionsLoading,
  hasActiveFilters,
  invalidDateRange,
  onFiltersChange,
  onUtmFilterChange,
  onResetFilters,
}: {
  query: UseQueryResult<Paginated<FreshLead>>
  page: number
  onPageChange: (page: number) => void
  canManage: boolean
  filters: LeadFilters
  assignees: CrmAssignee[]
  utmOptions: LeadUtmOptions | undefined
  utmOptionsLoading: boolean
  hasActiveFilters: boolean
  invalidDateRange: boolean
  onFiltersChange: (patch: Partial<LeadFilters>) => void
  onUtmFilterChange: (field: LeadUtmField, value: string) => void
  onResetFilters: () => void
}) {
  const activeUtmCount = Object.values(filters.utm).filter(Boolean).length
  const utmOptionCount = utmOptions
    ? Object.values(utmOptions).reduce((total, values) => total + values.length, 0)
    : 0

  return (
    <section className="panel crm-panel">
      <div className="crm-section-header">
        <div>
          <h2>Fresh Leads</h2>
          <p>Every incoming lead, with its source and full UTM attribution.</p>
          <p className="crm-age-legend">
            Ageing: Fresh &lt;24h · Warm 1–3d · Aging 3–7d · Stale 7–14d · Cold
            14d+
          </p>
        </div>
        <div className="crm-section-actions">
          {query.isFetching ? <Spinner size="sm" label="Refreshing leads" /> : null}
          <Button
            variant="secondary"
            size="sm"
            icon={<RefreshCw size={14} />}
            onClick={() => void query.refetch()}
          >
            Refresh
          </Button>
        </div>
      </div>

      <div className="crm-filterbar">
        <div className="crm-filter-search-row">
          <SearchInput
            placeholder="Search name, phone, email, destination, source, UTM or campaign…"
            value={filters.search}
            onChange={(event) => onFiltersChange({ search: event.target.value })}
            aria-label="Search leads"
          />
          <Button
            variant="ghost"
            size="sm"
            icon={<RotateCcw size={13} />}
            onClick={onResetFilters}
            disabled={!hasActiveFilters}
          >
            Reset
          </Button>
        </div>

        <div className="crm-filter-grid">
          <label className="crm-filter-field">
            <span>Created from</span>
            <input
              className="input crm-filter-input"
              type="datetime-local"
              value={filters.from}
              max={filters.to || undefined}
              onChange={(event) => onFiltersChange({ from: event.target.value })}
            />
          </label>
          <label className="crm-filter-field">
            <span>Created to</span>
            <input
              className="input crm-filter-input"
              type="datetime-local"
              value={filters.to}
              min={filters.from || undefined}
              onChange={(event) => onFiltersChange({ to: event.target.value })}
            />
          </label>
          <label className="crm-filter-field">
            <span>Status</span>
            <select
              className="select crm-filter-input"
              value={filters.status}
              onChange={(event) =>
                onFiltersChange({ status: event.target.value as LeadStatus | '' })
              }
            >
              <option value="">All statuses</option>
              {LEAD_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {LEAD_STATUS_LABELS[status]}
                </option>
              ))}
            </select>
          </label>
          <label className="crm-filter-field">
            <span>Lead temperature</span>
            <select
              className="select crm-filter-input"
              value={filters.heat}
              onChange={(event) =>
                onFiltersChange({ heat: event.target.value as LeadHeatFilter })
              }
            >
              <option value="">All leads</option>
              <option value="hot">Hot leads</option>
              <option value="not_hot">Not hot</option>
            </select>
          </label>
          <label className="crm-filter-field">
            <span>Assigned to</span>
            <select
              className="select crm-filter-input"
              value={filters.assignedTo}
              onChange={(event) => onFiltersChange({ assignedTo: event.target.value })}
            >
              <option value="">Any assignee</option>
              <option value="unassigned">Unassigned</option>
              {assignees.map((assignee) => (
                <option key={assignee.id} value={assignee.id}>
                  {assignee.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <details className="crm-utm-filter-panel">
          <summary>
            <ChevronDown size={13} className="crm-utm-chevron" />
            <span>UTM attribution filters</span>
            {activeUtmCount ? (
              <span className="crm-filter-count">{activeUtmCount}</span>
            ) : null}
            <span className="crm-utm-option-count">
              {utmOptionsLoading
                ? 'Loading stored values…'
                : `${utmOptionCount} stored value${utmOptionCount === 1 ? '' : 's'}`}
            </span>
          </summary>
          <div className="crm-utm-filter-grid">
            {UTM_FIELDS.map((field) => {
              const storedValues = utmOptions?.[field.key] ?? []
              const selectedValue = filters.utm[field.key]
              const visibleValues =
                selectedValue && !storedValues.includes(selectedValue)
                  ? [selectedValue, ...storedValues]
                  : storedValues

              return (
                <label className="crm-filter-field" key={field.key}>
                  <span>{field.label}</span>
                  <select
                    className="select crm-filter-input"
                    value={selectedValue ?? ''}
                    onChange={(event) =>
                      onUtmFilterChange(field.key, event.target.value)
                    }
                    aria-label={`Filter by ${field.label}`}
                  >
                    <option value="">Any {field.label.toLowerCase()}</option>
                    {visibleValues.map((value) => (
                      <option key={value} value={value}>
                        {value}
                      </option>
                    ))}
                  </select>
                </label>
              )
            })}
          </div>
        </details>

        {hasActiveFilters && !invalidDateRange && query.data ? (
          <p className="crm-filter-result" aria-live="polite">
            Showing <strong>{query.data.meta.total}</strong>{' '}
            {query.data.meta.total === 1 ? 'matching lead' : 'matching leads'}.
          </p>
        ) : null}
      </div>

      {invalidDateRange ? (
        <div className="form-alert">
          The “Created to” date must be on or after the “Created from” date.
        </div>
      ) : query.isError ? (
        <div className="form-alert">{errorMessage(query.error)}</div>
      ) : null}

      {!invalidDateRange &&
        (query.isLoading ? (
          <div className="panel-loading">
            <Spinner />
          </div>
        ) : query.data?.data.length ? (
          <>
            <div className="crm-lead-grid">
              {query.data.data.map((lead) => (
                <FreshLeadCard lead={lead} key={lead.id} canManage={canManage} />
              ))}
            </div>
            <Pagination
              meta={{ ...query.data.meta, page }}
              onPageChange={onPageChange}
            />
          </>
        ) : (
          <EmptyState
            icon={<UsersRound size={22} />}
            title={hasActiveFilters ? 'No leads match these filters' : 'No fresh leads yet'}
            description={
              hasActiveFilters
                ? 'Try a broader search term, adjust the dates, or reset the filters.'
                : 'Leads posted to the public intake API will appear here automatically.'
            }
          />
        ))}
    </section>
  )
}

function FreshLeadCard({ lead, canManage }: { lead: FreshLead; canManage: boolean }) {
  const navigate = useNavigate()
  const { pushToast } = useToast()
  const initials = lead.leadInfo.name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
  const sourceUrl = isHttpUrl(lead.leadSource.leadSourceUrl)
    ? lead.leadSource.leadSourceUrl
    : null
  const leadPath = `/crm/leads/${lead.id}`
  const opportunityPath = `${leadPath}?action=opportunity`

  const copy = async (value: string, label: string) => {
    if (!value) {
      pushToast(`No ${label} available for this lead.`, 'error')
      return
    }
    try {
      await navigator.clipboard.writeText(value)
      pushToast(`${label} copied.`)
    } catch {
      pushToast(`Could not copy ${label}.`, 'error')
    }
  }

  return (
    <article className="crm-lead-card">
      <div className="crm-lead-head">
        <span className="crm-lead-avatar">{initials || 'L'}</span>
        <div className="crm-lead-title">
          <strong>{lead.leadInfo.name}</strong>
          <span>{lead.leadInfo.destination || 'Destination not provided'}</span>
        </div>
        <div className="crm-lead-badges">
          {lead.isHot ? (
            <Badge tone="danger">
              <Flame size={10} /> Hot
            </Badge>
          ) : null}
          <Badge tone={LEAD_STATUS_TONES[lead.status]}>
            {LEAD_STATUS_LABELS[lead.status]}
          </Badge>
          <Badge tone={AGE_TONES[lead.age.stage]}>{lead.age.label}</Badge>
        </div>
      </div>

      <div className="crm-lead-contact">
        <span>
          <Phone size={13} />
          {lead.leadInfo.phoneNumber || '—'}
          {lead.leadInfo.phoneNumber ? (
            <button
              type="button"
              className="crm-copy-button"
              onClick={() => void copy(lead.leadInfo.phoneNumber, 'Phone number')}
              aria-label="Copy phone number"
              title="Copy phone number"
            >
              <Copy size={11} />
            </button>
          ) : null}
        </span>
        <span>
          <Mail size={13} />
          {lead.leadInfo.email || '—'}
          {lead.leadInfo.email ? (
            <button
              type="button"
              className="crm-copy-button"
              onClick={() => void copy(lead.leadInfo.email, 'Email')}
              aria-label="Copy email"
              title="Copy email"
            >
              <Copy size={11} />
            </button>
          ) : null}
        </span>
        <span>
          <Clock size={13} />
          {formatDateTime(lead.leadInfo.autoLeadCreationTime)}
        </span>
      </div>

      <section className="crm-card-section">
        <span className="crm-card-label">
          <Globe2 size={12} />
          Lead source
        </span>
        <div className="crm-source-row">
          {sourceUrl ? (
            <a href={sourceUrl} target="_blank" rel="noreferrer">
              {lead.leadSource.leadSourceUrl}
            </a>
          ) : (
            <span className="crm-muted-value">
              {lead.leadSource.leadSourceUrl || 'No source URL'}
            </span>
          )}
          <Badge tone="neutral">
            {lead.leadSource.leadSourcePosition || 'Position not provided'}
          </Badge>
        </div>
      </section>

      <section className="crm-card-section">
        <span className="crm-card-label">
          <Megaphone size={12} />
          UTM & attribution
        </span>
        <dl className="crm-utm-grid">
          {UTM_FIELDS.map((field) => (
            <div className="crm-utm-item" key={field.key}>
              <dt>{field.label}</dt>
              <dd>{lead.leadUtmSource[field.key] || '—'}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="crm-lead-assignee">
        {lead.assignedTo ? (
          <span>
            Assigned to <strong>{lead.assignedTo.name}</strong>
          </span>
        ) : (
          <span className="muted">Unassigned — assign a salesperson before creating an opportunity.</span>
        )}
      </div>

      <div className="crm-lead-actions">
        <Button
          size="sm"
          variant="secondary"
          onClick={() => navigate(leadPath)}
        >
          Open lead
        </Button>
        {canManage ? (
          <Button
            size="sm"
            variant="primary"
            icon={<ArrowUpRight size={13} />}
            onClick={() => navigate(opportunityPath)}
            disabled={!lead.assignedTo}
            title={
              lead.assignedTo
                ? 'Create an opportunity against this lead'
                : 'Assign a salesperson first'
            }
          >
            Create Opportunity
          </Button>
        ) : null}
      </div>

      <footer className="crm-lead-footer">
        <span>UUID</span>
        <code>{lead.id}</code>
      </footer>
    </article>
  )
}

function OpportunityView({
  query,
  page,
  onPageChange,
  onCreate,
}: {
  query: UseQueryResult<Paginated<Opportunity>>
  page: number
  onPageChange: (page: number) => void
  onCreate: (input: CreateOpportunityInput) => Promise<Opportunity>
}) {
  const opportunityData = query.data
  const opportunities = opportunityData?.data ?? []

  return (
    <div className="crm-opportunity-layout">
      <section className="panel">
        <div className="crm-section-header">
          <div>
            <h2>Create Opportunity</h2>
            <p>Turn a qualified conversation into a tracked sales opportunity.</p>
          </div>
          <span className="panel-icon">
            <Target size={18} />
          </span>
        </div>
        <OpportunityForm onCreate={onCreate} />
      </section>

      <section className="panel">
        <div className="crm-section-header">
          <div>
            <h2>Recent Opportunities</h2>
            <p>The newest opportunities in the pipeline.</p>
          </div>
          <span className="panel-icon">
            <TrendingUp size={18} />
          </span>
        </div>

        {query.isError ? <div className="form-alert">{errorMessage(query.error)}</div> : null}
        {query.isLoading ? (
          <div className="panel-loading">
            <Spinner />
          </div>
        ) : opportunityData && opportunities.length ? (
          <>
            <div className="crm-opportunity-list">
              {opportunities.map((opportunity) => (
                <article className="crm-opportunity-item" key={opportunity.id}>
                  <span className="crm-opportunity-icon">
                    <BriefcaseBusiness size={15} />
                  </span>
                  <div className="crm-opportunity-copy">
                    <strong>{opportunity.name}</strong>
                    <span>
                      {opportunity.contactName || 'No contact'}
                      {opportunity.destination ? ` · ${opportunity.destination}` : ''}
                    </span>
                    <small>{formatDateTime(opportunity.createdAt)}</small>
                  </div>
                  <div className="crm-opportunity-meta">
                    <Badge tone={STAGE_TONES[opportunity.stage]}>
                      {STAGE_LABELS[opportunity.stage]}
                    </Badge>
                    <strong>{formatValue(opportunity.estimatedValue)}</strong>
                  </div>
                </article>
              ))}
            </div>
            <Pagination meta={{ ...opportunityData.meta, page }} onPageChange={onPageChange} />
          </>
        ) : (
          <EmptyState
            icon={<TrendingUp size={22} />}
            title="No opportunities yet"
            description="Create the first opportunity to start the pipeline."
          />
        )}
      </section>
    </div>
  )
}

function OpportunityForm({
  onCreate,
}: {
  onCreate: (input: CreateOpportunityInput) => Promise<Opportunity>
}) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<OpportunityFormValues>({
    resolver: zodResolver(opportunitySchema),
    defaultValues: {
      name: '',
      contactName: '',
      email: '',
      phoneNumber: '',
      destination: '',
      estimatedValue: '',
      stage: 'new',
      notes: '',
    },
  })

  const mutation = useMutation({
    mutationFn: (values: OpportunityFormValues) =>
      onCreate({
        name: values.name,
        contactName: values.contactName,
        email: values.email,
        phoneNumber: values.phoneNumber,
        destination: values.destination,
        estimatedValue:
          values.estimatedValue && values.estimatedValue !== ''
            ? Number(values.estimatedValue)
            : null,
        stage: values.stage,
        notes: values.notes,
      }),
    onSuccess: () => reset(),
  })

  return (
    <form
      className="form-stack"
      onSubmit={handleSubmit((values) => mutation.mutate(values))}
    >
      {mutation.isError ? (
        <div className="form-alert">{errorMessage(mutation.error)}</div>
      ) : null}

      <div className="form-grid two-columns">
        <Field
          label="Opportunity name"
          htmlFor="opportunity-name"
          error={errors.name?.message}
          required
        >
          <input id="opportunity-name" className="input" {...register('name')} />
        </Field>
        <Field label="Contact name" htmlFor="opportunity-contact">
          <input id="opportunity-contact" className="input" {...register('contactName')} />
        </Field>
      </div>

      <div className="form-grid two-columns">
        <Field label="Email" htmlFor="opportunity-email" error={errors.email?.message}>
          <input
            id="opportunity-email"
            className="input"
            type="email"
            {...register('email')}
          />
        </Field>
        <Field label="Phone" htmlFor="opportunity-phone">
          <input id="opportunity-phone" className="input" {...register('phoneNumber')} />
        </Field>
      </div>

      <div className="form-grid two-columns">
        <Field label="Destination" htmlFor="opportunity-destination">
          <input
            id="opportunity-destination"
            className="input"
            {...register('destination')}
          />
        </Field>
        <Field
          label="Estimated value"
          htmlFor="opportunity-value"
          error={errors.estimatedValue?.message}
        >
          <input
            id="opportunity-value"
            className="input"
            inputMode="decimal"
            {...register('estimatedValue')}
          />
        </Field>
      </div>

      <Field label="Stage" htmlFor="opportunity-stage">
        <select id="opportunity-stage" className="select" {...register('stage')}>
          {Object.entries(STAGE_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Notes" htmlFor="opportunity-notes">
        <textarea
          id="opportunity-notes"
          className="textarea"
          rows={3}
          {...register('notes')}
        />
      </Field>

      <div className="crm-form-actions">
        <Button
          type="submit"
          variant="primary"
          icon={<Plus size={15} />}
          loading={mutation.isPending}
        >
          Create opportunity
        </Button>
      </div>
    </form>
  )
}
