import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  CalendarCheck,
  CalendarDays,
  Clock,
  Copy,
  Flame,
  Globe2,
  Mail,
  MapPin,
  Megaphone,
  MessageCircle,
  NotebookPen,
  Pencil,
  Phone,
  Plus,
  Plane,
  Sparkles,
  UserCheck,
  UsersRound,
} from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { z } from 'zod'

import { errorMessage } from '../api/client'
import {
  addLeadActivity,
  addLeadBooking,
  addLeadNote,
  createOpportunity,
  getFreshLead,
  listCrmAssignees,
  listTripBatches,
  updateFreshLead,
} from '../api/endpoints'
import type {
  AddLeadActivityInput,
  AddLeadBookingInput,
  AddLeadNoteInput,
  FreshLead,
  LeadActivityChannel,
  LeadBookingKind,
  LeadStatus,
  LeadUtmSource,
  OpportunityStage,
  Trip,
  TripBatch,
  UpdateFreshLeadInput,
} from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { PERMISSIONS } from '../auth/permissions'
import { TripPicker } from '../components/trips/TripPicker'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { Field } from '../components/ui/Field'
import { Modal } from '../components/ui/Modal'
import { PageHeader } from '../components/ui/PageHeader'
import { Spinner } from '../components/ui/Spinner'
import { useToast } from '../components/ui/Toast'
import {
  AGE_TONES,
  LEAD_STATUS_LABELS,
  LEAD_STATUS_TONES,
  UTM_FIELDS,
  formatValue,
  isHttpUrl,
} from '../utils/crm'
import { formatDateTime } from '../utils/format'
import { formatTripBatchRange } from '../utils/trips'

type LeadTab = 'info' | 'activity' | 'notes' | 'booking'

const TAB_LABELS: Record<LeadTab, string> = {
  info: 'Lead Information',
  activity: 'Sales Activity',
  notes: 'Notes & Remarks',
  booking: 'Create Booking',
}

const EDITABLE_STATUSES: Array<{ value: Exclude<LeadStatus, 'fresh'>; label: string }> = [
  { value: 'follow_up', label: 'Follow Up' },
  { value: 'lost', label: 'Lost' },
  { value: 'won', label: 'Won' },
  { value: 'unassigned', label: 'Unassigned' },
]

const ACTIVITY_CHANNELS: Array<{ value: LeadActivityChannel; label: string }> = [
  { value: 'call', label: 'Call' },
  { value: 'email', label: 'Email' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'meeting', label: 'Meeting' },
  { value: 'other', label: 'Other' },
]

const STAGE_LABELS: Record<OpportunityStage, string> = {
  new: 'New',
  qualified: 'Qualified',
  proposal: 'Proposal',
  won: 'Won',
  lost: 'Lost',
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const optionalEmail = z
  .string()
  .trim()
  .max(254)
  .refine((value) => !value || emailPattern.test(value), 'Enter a valid email address.')
  .optional()

const editLeadSchema = z.object({
  name: z.string().trim().min(1, 'Name is required.').max(150),
  phoneNumber: z.string().trim().max(40).optional(),
  email: optionalEmail,
  destination: z.string().trim().max(200).optional(),
  leadSourceUrl: z.string().trim().max(2_000).optional(),
  leadSourcePosition: z.string().trim().max(200).optional(),
  leadUtmSource: z.record(z.string(), z.string().trim().max(255).optional()).optional(),
})
type EditLeadFormValues = z.infer<typeof editLeadSchema>

const salesProfileSchema = z.object({
  budget: z
    .string()
    .trim()
    .refine(
      (value) => value === '' || (Number.isFinite(Number(value)) && Number(value) >= 0),
      'Enter a valid non-negative budget.',
    )
    .optional(),
  travelDate: z.string().trim().optional(),
  travellers: z
    .string()
    .trim()
    .refine(
      (value) =>
        value === '' || (Number.isInteger(Number(value)) && Number(value) >= 1),
      'Enter a valid number of travellers.',
    )
    .optional(),
  requirements: z.string().trim().max(5_000).optional(),
})
type SalesProfileFormValues = z.infer<typeof salesProfileSchema>

const activitySchema = z.object({
  channel: z.enum(['call', 'email', 'whatsapp', 'meeting', 'other']),
  summary: z.string().trim().min(1, 'Add a short activity summary.').max(3_000),
  occurredAt: z.string().optional(),
})
type ActivityFormValues = z.infer<typeof activitySchema>

const noteSchema = z.object({
  text: z.string().trim().min(1, 'Write a note or remark.').max(5_000),
})
type NoteFormValues = z.infer<typeof noteSchema>

const opportunitySchema = z.object({
  name: z.string().trim().min(2, 'Give the opportunity a name.').max(150),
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

export function CrmLeadPage() {
  const { id = '' } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { pushToast } = useToast()
  const { can } = useAuth()
  const canManage = can(PERMISSIONS.CRM_MANAGE)
  const [tab, setTab] = useState<LeadTab>('info')
  const [editOpen, setEditOpen] = useState(false)
  const [opportunityOpen, setOpportunityOpen] = useState(
    searchParams.get('action') === 'opportunity',
  )

  const leadQuery = useQuery({
    queryKey: ['crm', 'lead', id],
    queryFn: () => getFreshLead(id),
    enabled: Boolean(id),
  })
  const assigneesQuery = useQuery({
    queryKey: ['crm', 'assignees'],
    queryFn: listCrmAssignees,
    enabled: canManage,
    staleTime: 5 * 60_000,
  })

  const lead = leadQuery.data

  const updateMutation = useMutation({
    mutationFn: (input: UpdateFreshLeadInput) => updateFreshLead(id, input),
    onSuccess: (updated) => {
      queryClient.setQueryData(['crm', 'lead', id], updated)
      void queryClient.invalidateQueries({ queryKey: ['crm', 'leads'] })
    },
  })

  const savePatch = async (input: UpdateFreshLeadInput, message: string) => {
    try {
      await updateMutation.mutateAsync(input)
      pushToast(message)
    } catch (error) {
      pushToast(errorMessage(error), 'error')
      throw error
    }
  }

  const applyUpdatedLead = (updated: FreshLead) => {
    queryClient.setQueryData(['crm', 'lead', id], updated)
    void queryClient.invalidateQueries({ queryKey: ['crm', 'leads'] })
  }

  const copy = async (value: string, label: string) => {
    if (!value) {
      pushToast(`No ${label} available.`, 'error')
      return
    }
    try {
      await navigator.clipboard.writeText(value)
      pushToast(`${label} copied.`)
    } catch {
      pushToast(`Could not copy ${label}.`, 'error')
    }
  }

  if (leadQuery.isLoading) {
    return (
      <div className="page-stack">
        <BackToCrm />
        <div className="panel panel-loading">
          <Spinner label="Loading lead" />
        </div>
      </div>
    )
  }

  if (leadQuery.isError || !lead) {
    return (
      <div className="page-stack">
        <BackToCrm />
        <div className="form-alert">
          {leadQuery.isError ? errorMessage(leadQuery.error) : 'Lead not found.'}
        </div>
      </div>
    )
  }

  const activeStatus = lead.status === 'fresh' ? '' : lead.status
  const assignees = assigneesQuery.data ?? []

  return (
    <div className="page-stack lead-workspace">
      <BackToCrm />
      <PageHeader
        eyebrow="CRM / Lead workspace"
        title={lead.leadInfo.name}
        description={
          lead.assignedTo
            ? `Assigned to ${lead.assignedTo.name} · ${lead.leadInfo.destination || 'Destination not set'}`
            : 'Unassigned lead · assign a salesperson to start working the opportunity.'
        }
        actions={
          <Button
            variant="primary"
            icon={<Sparkles size={15} />}
            onClick={() => setOpportunityOpen(true)}
            disabled={!canManage || !lead.assignedTo}
            title={
              !lead.assignedTo
                ? 'Assign a salesperson before creating an opportunity'
                : 'Create an opportunity against this lead'
            }
          >
            Create Opportunity
          </Button>
        }
      />

      <div className="lead-topbar">
        <div className="lead-topbar-actions">
          <Button
            size="sm"
            variant={lead.isHot ? 'danger' : 'secondary'}
            icon={<Flame size={14} />}
            onClick={() =>
              void savePatch(
                { isHot: !lead.isHot },
                lead.isHot ? 'Lead removed from hot leads.' : 'Lead marked as hot.',
              ).catch(() => undefined)
            }
            disabled={!canManage || updateMutation.isPending}
          >
            {lead.isHot ? 'Hot lead' : 'Mark as hot'}
          </Button>

          <label className="lead-inline-control">
            <span>Status</span>
            <select
              className="select"
              value={activeStatus}
              onChange={(event) => {
                if (event.target.value) {
                  void savePatch(
                    { status: event.target.value as Exclude<LeadStatus, 'fresh'> },
                    'Lead status updated.',
                  ).catch(() => undefined)
                }
              }}
              disabled={!canManage || updateMutation.isPending}
              aria-label="Lead status"
            >
              <option value="">Mark as…</option>
              {EDITABLE_STATUSES.map((status) => (
                <option key={status.value} value={status.value}>
                  {status.label}
                </option>
              ))}
            </select>
          </label>

          <label className="lead-inline-control">
            <span>Assigned salesperson</span>
            <select
              className="select"
              value={lead.assignedTo?.userId ?? ''}
              onChange={(event) =>
                void savePatch(
                  { assignedToId: event.target.value || null },
                  event.target.value
                    ? assignees.find((user) => user.id === event.target.value)?.name
                      ? `Lead assigned to ${
                          assignees.find((user) => user.id === event.target.value)?.name
                        }.`
                      : 'Lead assigned.'
                    : 'Lead unassigned.',
                ).catch(() => undefined)
              }
              disabled={!canManage || updateMutation.isPending || assigneesQuery.isLoading}
              aria-label="Assigned salesperson"
            >
              <option value="">Unassigned</option>
              {assignees.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <section className="panel lead-summary-panel">
        <div className="lead-identity">
          <span className="lead-avatar">{initials(lead)}</span>
          <div className="lead-identity-copy">
            <div className="lead-identity-badges">
              {lead.isHot ? (
                <Badge tone="danger">
                  <Flame size={11} /> Hot lead
                </Badge>
              ) : null}
              <Badge tone={LEAD_STATUS_TONES[lead.status]}>
                {LEAD_STATUS_LABELS[lead.status]}
              </Badge>
              <Badge tone={AGE_TONES[lead.age.stage]}>{lead.age.label}</Badge>
            </div>
            <div className="lead-quick-contact">
              <span>
                <Phone size={13} />
                {lead.leadInfo.phoneNumber || 'No phone'}
                {lead.leadInfo.phoneNumber ? (
                  <button
                    type="button"
                    className="crm-copy-button"
                    onClick={() => void copy(lead.leadInfo.phoneNumber, 'Phone number')}
                    aria-label="Copy phone number"
                  >
                    <Copy size={11} />
                  </button>
                ) : null}
              </span>
              <span>
                <Mail size={13} />
                {lead.leadInfo.email || 'No email'}
                {lead.leadInfo.email ? (
                  <button
                    type="button"
                    className="crm-copy-button"
                    onClick={() => void copy(lead.leadInfo.email, 'Email')}
                    aria-label="Copy email"
                  >
                    <Copy size={11} />
                  </button>
                ) : null}
              </span>
              <span>
                <MapPin size={13} />
                {lead.leadInfo.destination || 'Destination not set'}
              </span>
              <span>
                <Clock size={13} />
                Created {formatDateTime(lead.leadInfo.autoLeadCreationTime)}
              </span>
            </div>
          </div>
        </div>
      </section>

      <div className="view-switch lead-tabs" aria-label="Lead workspace tabs">
        {(Object.keys(TAB_LABELS) as LeadTab[]).map((key) => (
          <button
            type="button"
            key={key}
            className={`view-switch-btn${tab === key ? ' is-active' : ''}`}
            aria-pressed={tab === key}
            onClick={() => setTab(key)}
          >
            {TAB_LABELS[key]}
            {key === 'activity' ? (
              <span className="crm-tab-count">{lead.activities.length}</span>
            ) : null}
            {key === 'notes' && lead.notes.length ? (
              <span className="crm-tab-count">{lead.notes.length}</span>
            ) : null}
          </button>
        ))}
      </div>

      {tab === 'info' ? (
        <LeadInformationTab
          lead={lead}
          onEdit={() => setEditOpen(true)}
          onCopy={copy}
        />
      ) : null}

      {tab === 'activity' ? (
        <SalesActivityTab
          lead={lead}
          canManage={canManage}
          onSaveProfile={savePatch}
          onAddActivity={async (input) => {
            const updated = await addLeadActivity(lead.id, input)
            applyUpdatedLead(updated)
            pushToast('Activity added to the follow-up thread.')
            return updated
          }}
        />
      ) : null}

      {tab === 'notes' ? (
        <NotesTab
          lead={lead}
          canManage={canManage}
          onAddNote={async (input) => {
            const updated = await addLeadNote(lead.id, input)
            applyUpdatedLead(updated)
            pushToast('Note added.')
            return updated
          }}
        />
      ) : null}

      {tab === 'booking' ? (
        <BookingTab
          lead={lead}
          canManage={canManage}
          onAddBooking={async (input) => {
            const updated = await addLeadBooking(lead.id, input)
            applyUpdatedLead(updated)
            pushToast('Booking created against this lead.')
            return updated
          }}
        />
      ) : null}

      {editOpen ? (
        <EditLeadModal
          lead={lead}
          onClose={() => setEditOpen(false)}
          onSave={async (input) => {
            await savePatch(input, 'Lead information updated.')
            setEditOpen(false)
          }}
        />
      ) : null}

      {opportunityOpen && lead.assignedTo ? (
        <CreateLeadOpportunityModal
          lead={lead}
          onClose={() => setOpportunityOpen(false)}
          onCreated={(name) => {
            setOpportunityOpen(false)
            pushToast(`Opportunity “${name}” created for this lead.`)
            void queryClient.invalidateQueries({ queryKey: ['crm', 'opportunities'] })
            navigate('/crm')
          }}
        />
      ) : null}
    </div>
  )
}

function BackToCrm() {
  return (
    <Link to="/crm" className="text-link lead-back-link">
      <ArrowLeft size={14} />
      Fresh Leads
    </Link>
  )
}

function LeadInformationTab({
  lead,
  onEdit,
  onCopy,
}: {
  lead: FreshLead
  onEdit: () => void
  onCopy: (value: string, label: string) => Promise<void>
}) {
  return (
    <div className="lead-tab-stack">
      <section className="panel">
        <div className="crm-section-header">
          <div>
            <h2>Lead Information</h2>
            <p>Everything captured by the lead source, plus the current CRM state.</p>
          </div>
          <div className="crm-section-actions">
            <Button size="sm" variant="secondary" icon={<Pencil size={14} />} onClick={onEdit}>
              Edit information
            </Button>
          </div>
        </div>

        <div className="detail-grid">
          <DetailFact label="Kind">
            <Badge tone="info">Lead</Badge>
          </DetailFact>
          <DetailFact label="Name">{lead.leadInfo.name}</DetailFact>
          <DetailFact label="Phone">
            <button
              type="button"
              className="lead-copy-value"
              onClick={() => void onCopy(lead.leadInfo.phoneNumber, 'Phone number')}
              disabled={!lead.leadInfo.phoneNumber}
            >
              {lead.leadInfo.phoneNumber || '—'}
              {lead.leadInfo.phoneNumber ? <Copy size={11} /> : null}
            </button>
          </DetailFact>
          <DetailFact label="Email">
            <button
              type="button"
              className="lead-copy-value"
              onClick={() => void onCopy(lead.leadInfo.email, 'Email')}
              disabled={!lead.leadInfo.email}
            >
              {lead.leadInfo.email || '—'}
              {lead.leadInfo.email ? <Copy size={11} /> : null}
            </button>
          </DetailFact>
          <DetailFact label="Destination">
            {lead.leadInfo.destination || '—'}
          </DetailFact>
          <DetailFact label="Source position">
            {lead.leadSource.leadSourcePosition || '—'}
          </DetailFact>
          <DetailFact label="Lead source">
            {isHttpUrl(lead.leadSource.leadSourceUrl) ? (
              <a
                href={lead.leadSource.leadSourceUrl}
                target="_blank"
                rel="noreferrer"
                className="lead-link"
              >
                {lead.leadSource.leadSourceUrl}
              </a>
            ) : (
              lead.leadSource.leadSourceUrl || '—'
            )}
          </DetailFact>
          <DetailFact label="Assigned to">
            {lead.assignedTo ? lead.assignedTo.name : 'Unassigned'}
          </DetailFact>
          <DetailFact label="Lead age">{lead.age.label}</DetailFact>
          <DetailFact label="Created at">
            {formatDateTime(lead.leadInfo.autoLeadCreationTime)}
          </DetailFact>
          <DetailFact label="Last updated">{formatDateTime(lead.updatedAt)}</DetailFact>
          <DetailFact label="Status">
            <Badge tone={LEAD_STATUS_TONES[lead.status]}>
              {LEAD_STATUS_LABELS[lead.status]}
            </Badge>
          </DetailFact>
        </div>

        <div className="detail-id">
          <span className="detail-label">Lead UUID</span>
          <code>{lead.id}</code>
        </div>
      </section>

      <section className="panel">
        <div className="crm-section-header">
          <div>
            <h2>Source & UTM Attribution</h2>
            <p>The complete attribution trail received with this lead.</p>
          </div>
          <span className="panel-icon">
            <Megaphone size={18} />
          </span>
        </div>
        <div className="lead-source-url">
          <Globe2 size={14} />
          {isHttpUrl(lead.leadSource.leadSourceUrl) ? (
            <a
              href={lead.leadSource.leadSourceUrl}
              target="_blank"
              rel="noreferrer"
              className="lead-link"
            >
              {lead.leadSource.leadSourceUrl}
            </a>
          ) : (
            <span>{lead.leadSource.leadSourceUrl || 'No source URL received'}</span>
          )}
        </div>
        <dl className="crm-utm-grid">
          {UTM_FIELDS.map((field) => (
            <div className="crm-utm-item" key={field.key}>
              <dt>{field.label}</dt>
              <dd>{lead.leadUtmSource[field.key] || '—'}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  )
}

function SalesActivityTab({
  lead,
  canManage,
  onSaveProfile,
  onAddActivity,
}: {
  lead: FreshLead
  canManage: boolean
  onSaveProfile: (input: UpdateFreshLeadInput, message: string) => Promise<void>
  onAddActivity: (input: AddLeadActivityInput) => Promise<FreshLead>
}) {
  const profileMutation = useMutation({
    mutationFn: async (values: SalesProfileFormValues) =>
      onSaveProfile(
        {
          salesProfile: {
            budget:
              values.budget && values.budget !== '' ? Number(values.budget) : null,
            travelDate: values.travelDate || null,
            travellers:
              values.travellers && values.travellers !== ''
                ? Number(values.travellers)
                : null,
            requirements: values.requirements ?? '',
          },
        },
        'Customer information saved.',
      ),
  })

  const {
    register: registerProfile,
    handleSubmit: handleProfileSubmit,
    formState: { errors: profileErrors },
  } = useForm<SalesProfileFormValues>({
    resolver: zodResolver(salesProfileSchema),
    defaultValues: {
      budget: lead.salesProfile.budget?.toString() ?? '',
      travelDate: lead.salesProfile.travelDate ?? '',
      travellers: lead.salesProfile.travellers?.toString() ?? '',
      requirements: lead.salesProfile.requirements ?? '',
    },
  })

  const activityMutation = useMutation({
    mutationFn: async (values: ActivityFormValues) =>
      onAddActivity({
        channel: values.channel,
        summary: values.summary,
        occurredAt: values.occurredAt
          ? new Date(values.occurredAt).toISOString()
          : undefined,
      }),
    onSuccess: () => resetActivity(),
  })

  const {
    register: registerActivity,
    handleSubmit: handleActivitySubmit,
    reset: resetActivity,
    formState: { errors: activityErrors },
  } = useForm<ActivityFormValues>({
    resolver: zodResolver(activitySchema),
    defaultValues: {
      channel: 'call',
      summary: '',
      occurredAt: '',
    },
  })

  return (
    <div className="lead-tab-stack">
      <section className="panel">
        <div className="crm-section-header">
          <div>
            <h2>Customer Information</h2>
            <p>What the salesperson learned from the customer.</p>
          </div>
          <span className="panel-icon">
            <UsersRound size={18} />
          </span>
        </div>
        <form
          className="form-stack"
          onSubmit={handleProfileSubmit((values) => profileMutation.mutate(values))}
        >
          {profileMutation.isError ? (
            <div className="form-alert">{errorMessage(profileMutation.error)}</div>
          ) : null}
          <div className="form-grid three-columns">
            <Field
              label="Budget"
              htmlFor="sales-budget"
              error={profileErrors.budget?.message}
            >
              <input
                id="sales-budget"
                className="input"
                inputMode="decimal"
                {...registerProfile('budget')}
              />
            </Field>
            <Field label="Travel date" htmlFor="sales-travel-date">
              <input
                id="sales-travel-date"
                className="input"
                type="date"
                {...registerProfile('travelDate')}
              />
            </Field>
            <Field
              label="Travellers"
              htmlFor="sales-travellers"
              error={profileErrors.travellers?.message}
            >
              <input
                id="sales-travellers"
                className="input"
                inputMode="numeric"
                {...registerProfile('travellers')}
              />
            </Field>
          </div>
          <Field label="Customer requirements" htmlFor="sales-requirements">
            <textarea
              id="sales-requirements"
              className="textarea"
              rows={3}
              placeholder="Dates, preferences, occasion, special requests…"
              {...registerProfile('requirements')}
            />
          </Field>
          <div className="crm-form-actions">
            <Button
              type="submit"
              variant="secondary"
              loading={profileMutation.isPending}
              disabled={!canManage}
            >
              Save customer information
            </Button>
          </div>
        </form>
      </section>

      <div className="lead-activity-layout">
        <section className="panel">
          <div className="crm-section-header">
            <div>
              <h2>Log a follow-up</h2>
              <p>Record every call, message, email, or meeting with the customer.</p>
            </div>
            <Badge tone="info">
              {lead.activities.length} follow-up{lead.activities.length === 1 ? '' : 's'}
            </Badge>
          </div>
          <form
            className="form-stack"
            onSubmit={handleActivitySubmit((values) =>
              activityMutation.mutate(values),
            )}
          >
            {activityMutation.isError ? (
              <div className="form-alert">{errorMessage(activityMutation.error)}</div>
            ) : null}
            <div className="form-grid two-columns">
              <Field label="Channel" htmlFor="activity-channel">
                <select
                  id="activity-channel"
                  className="select"
                  {...registerActivity('channel')}
                >
                  {ACTIVITY_CHANNELS.map((channel) => (
                    <option key={channel.value} value={channel.value}>
                      {channel.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="When" htmlFor="activity-time">
                <input
                  id="activity-time"
                  className="input"
                  type="datetime-local"
                  {...registerActivity('occurredAt')}
                />
              </Field>
            </div>
            <Field
              label="What happened?"
              htmlFor="activity-summary"
              error={activityErrors.summary?.message}
            >
              <textarea
                id="activity-summary"
                className="textarea"
                rows={3}
                placeholder="Called the customer to confirm travel dates…"
                {...registerActivity('summary')}
              />
            </Field>
            <div className="crm-form-actions">
              <Button
                type="submit"
                variant="primary"
                icon={<Plus size={14} />}
                loading={activityMutation.isPending}
                disabled={!canManage}
              >
                Add activity
              </Button>
            </div>
          </form>
        </section>

        <section className="panel">
          <div className="crm-section-header">
            <div>
              <h2>Activity thread</h2>
              <p>The follow-up history for this lead.</p>
            </div>
            <span className="panel-icon">
              <MessageCircle size={18} />
            </span>
          </div>
          {lead.activities.length ? (
            <div className="activity-timeline">
              {[...lead.activities].reverse().map((activity) => (
                <article className="activity-item" key={activity.id}>
                  <span className="activity-icon">
                    <ActivityIcon channel={activity.channel} />
                  </span>
                  <div className="activity-copy">
                    <div className="activity-head">
                      <strong>{channelLabel(activity.channel)}</strong>
                      <time>{formatDateTime(activity.occurredAt)}</time>
                    </div>
                    <p>{activity.summary}</p>
                    <span>
                      {activity.createdBy.name} · logged{' '}
                      {formatDateTime(activity.createdAt)}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<MessageCircle size={22} />}
              title="No activity yet"
              description="Log the first follow-up when you connect with the customer."
            />
          )}
        </section>
      </div>
    </div>
  )
}

function NotesTab({
  lead,
  canManage,
  onAddNote,
}: {
  lead: FreshLead
  canManage: boolean
  onAddNote: (input: AddLeadNoteInput) => Promise<FreshLead>
}) {
  const mutation = useMutation({
    mutationFn: (values: NoteFormValues) => onAddNote({ text: values.text }),
    onSuccess: () => reset(),
  })
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<NoteFormValues>({
    resolver: zodResolver(noteSchema),
    defaultValues: { text: '' },
  })

  return (
    <div className="lead-tab-stack">
      <section className="panel">
        <div className="crm-section-header">
          <div>
            <h2>Notes & Remarks</h2>
            <p>Context, reminders, and internal remarks for this lead.</p>
          </div>
          <span className="panel-icon">
            <NotebookPen size={18} />
          </span>
        </div>
        <form
          className="form-stack"
          onSubmit={handleSubmit((values) => mutation.mutate(values))}
        >
          {mutation.isError ? (
            <div className="form-alert">{errorMessage(mutation.error)}</div>
          ) : null}
          <Field label="Add a note" htmlFor="lead-note" error={errors.text?.message}>
            <textarea
              id="lead-note"
              className="textarea"
              rows={3}
              placeholder="Add an internal note or remark…"
              {...register('text')}
            />
          </Field>
          <div className="crm-form-actions">
            <Button
              type="submit"
              variant="primary"
              icon={<Plus size={14} />}
              loading={mutation.isPending}
              disabled={!canManage}
            >
              Save note
            </Button>
          </div>
        </form>
      </section>

      <section className="panel">
        {lead.notes.length ? (
          <div className="note-list">
            {[...lead.notes].reverse().map((note) => (
              <article className="note-item" key={note.id}>
                <span className="note-icon">
                  <NotebookPen size={14} />
                </span>
                <div>
                  <p>{note.text}</p>
                  <span>
                    {note.createdBy.name} · {formatDateTime(note.createdAt)}
                  </span>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<NotebookPen size={22} />}
            title="No notes yet"
            description="Add the first note or remark for this lead."
          />
        )}
      </section>
    </div>
  )
}

function BookingTab({
  lead,
  canManage,
  onAddBooking,
}: {
  lead: FreshLead
  canManage: boolean
  onAddBooking: (input: AddLeadBookingInput) => Promise<FreshLead>
}) {
  const [kind, setKind] = useState<LeadBookingKind>('trip')
  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null)
  const [selectedBatchId, setSelectedBatchId] = useState('')
  const batchesQuery = useQuery({
    queryKey: ['trip-batches', selectedTrip?.productId, 'booking'],
    queryFn: () => listTripBatches(selectedTrip?.productId ?? ''),
    enabled: Boolean(selectedTrip),
  })
  const batches: TripBatch[] = batchesQuery.data ?? []
  const selectedBatch =
    batches.find((batch) => batch.id === selectedBatchId) ?? batches[0] ?? null
  const hasBatches = batches.length > 0
  const batchDatesPending = Boolean(selectedTrip) && batchesQuery.isLoading
  const mutation = useMutation({
    mutationFn: (input: AddLeadBookingInput) => onAddBooking(input),
    onSuccess: () => {
      reset()
      setSelectedTrip(null)
    },
  })

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<BookingFormValues>({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      title: '',
      destination: lead.leadInfo.destination,
      travellers: '',
      startDate: '',
      endDate: '',
      serviceType: '',
      serviceDate: '',
      amount: '',
      notes: '',
    },
  })

  const submit = (values: BookingFormValues) => {
    mutation.mutate({
      kind,
      tripId: kind === 'trip' ? selectedTrip?.productId ?? null : null,
      title: values.title,
      destination: values.destination,
      travellers:
        kind === 'trip' && values.travellers ? Number(values.travellers) : null,
      startDate:
        kind === 'trip'
          ? hasBatches
            ? selectedBatch?.startDate ?? null
            : values.startDate || null
          : null,
      endDate:
        kind === 'trip'
          ? hasBatches
            ? selectedBatch?.endDate ?? null
            : values.endDate || null
          : null,
      serviceType: kind === 'service' ? values.serviceType || null : null,
      serviceDate: kind === 'service' ? values.serviceDate || null : null,
      amount: values.amount ? Number(values.amount) : null,
      notes: values.notes,
    })
  }

  const selectTrip = (trip: Trip | null) => {
    setSelectedTrip(trip)
    setSelectedBatchId('')
    if (trip) {
      setValue('title', trip.title, { shouldValidate: true, shouldDirty: true })
      const primaryDestination = trip.destinations.find((destination) => destination.isPrimary)
      if (primaryDestination) {
        setValue('destination', primaryDestination.name, {
          shouldValidate: true,
          shouldDirty: true,
        })
      }
    }
  }

  return (
    <div className="lead-tab-stack">
      <section className="panel">
        <div className="crm-section-header">
          <div>
            <h2>Create Booking</h2>
            <p>Start a trip booking or a standalone service booking for this lead.</p>
          </div>
          <span className="panel-icon">
            <CalendarCheck size={18} />
          </span>
        </div>

        <div className="view-switch booking-kind-switch" aria-label="Booking type">
          <button
            type="button"
            className={`view-switch-btn${kind === 'trip' ? ' is-active' : ''}`}
            aria-pressed={kind === 'trip'}
            onClick={() => setKind('trip')}
          >
            <Plane size={14} />
            Book a Trip
          </button>
          <button
            type="button"
            className={`view-switch-btn${kind === 'service' ? ' is-active' : ''}`}
            aria-pressed={kind === 'service'}
            onClick={() => setKind('service')}
          >
            <CalendarDays size={14} />
            Book Services
          </button>
        </div>

        <form className="form-stack" onSubmit={handleSubmit(submit)}>
          {mutation.isError ? (
            <div className="form-alert">{errorMessage(mutation.error)}</div>
          ) : null}
          {kind === 'trip' ? (
            <TripPicker
              selected={selectedTrip}
              onSelect={selectTrip}
              label="Map to trip (optional)"
            />
          ) : null}
          <div className="form-grid two-columns">
            <Field
              label={kind === 'trip' ? 'Trip name' : 'Service booking name'}
              htmlFor="booking-title"
              error={errors.title?.message}
              required
            >
              <input id="booking-title" className="input" {...register('title')} />
            </Field>
            <Field label="Destination" htmlFor="booking-destination">
              <input
                id="booking-destination"
                className="input"
                {...register('destination')}
              />
            </Field>
          </div>

          {kind === 'trip' ? (
            <div className={`form-grid ${hasBatches ? 'two-columns' : 'three-columns'}`}>
              <Field label="Travellers" htmlFor="booking-travellers">
                <input
                  id="booking-travellers"
                  className="input"
                  inputMode="numeric"
                  {...register('travellers')}
                />
              </Field>
              {hasBatches ? (
                <Field label="Departure batch" htmlFor="booking-batch">
                  <select
                    id="booking-batch"
                    className="select"
                    value={selectedBatch?.id ?? ''}
                    onChange={(event) => setSelectedBatchId(event.target.value)}
                  >
                    {batches.map((batch) => (
                      <option value={batch.id} key={batch.id}>
                        {formatTripBatchRange(batch)}
                      </option>
                    ))}
                  </select>
                </Field>
              ) : (
                <>
                  <Field label="Start date" htmlFor="booking-start">
                    <input
                      id="booking-start"
                      className="input"
                      type="date"
                      {...register('startDate')}
                    />
                  </Field>
                  <Field label="End date" htmlFor="booking-end">
                    <input
                      id="booking-end"
                      className="input"
                      type="date"
                      {...register('endDate')}
                    />
                  </Field>
                </>
              )}
            </div>
          ) : (
            <div className="form-grid two-columns">
              <Field label="Service type" htmlFor="booking-service-type">
                <select
                  id="booking-service-type"
                  className="select"
                  {...register('serviceType')}
                >
                  <option value="">Choose a service</option>
                  <option value="hotel">Hotel</option>
                  <option value="visa">Visa</option>
                  <option value="transfer">Transfer</option>
                  <option value="activity">Activity</option>
                  <option value="insurance">Insurance</option>
                  <option value="other">Other</option>
                </select>
              </Field>
              <Field label="Service date" htmlFor="booking-service-date">
                <input
                  id="booking-service-date"
                  className="input"
                  type="date"
                  {...register('serviceDate')}
                />
              </Field>
            </div>
          )}

          {kind === 'trip' && selectedTrip ? (
            <p className="field-hint">
              {batchDatesPending
                ? 'Loading departure batches…'
                : hasBatches
                  ? 'Booking dates come from the selected departure batch.'
                  : 'This trip has no departure batches yet; enter the start and end dates manually.'}
            </p>
          ) : null}

          <div className="form-grid two-columns">
            <Field label="Amount" htmlFor="booking-amount">
              <input
                id="booking-amount"
                className="input"
                inputMode="decimal"
                {...register('amount')}
              />
            </Field>
            <Field label="Notes" htmlFor="booking-notes">
              <input id="booking-notes" className="input" {...register('notes')} />
            </Field>
          </div>

          <div className="crm-form-actions">
            <Button
              type="submit"
              variant="primary"
              icon={<Plus size={14} />}
              loading={mutation.isPending}
              disabled={!canManage || batchDatesPending}
            >
              Create booking
            </Button>
          </div>
        </form>
      </section>

      <section className="panel">
        <div className="crm-section-header">
          <div>
            <h2>Bookings</h2>
            <p>Trips and services already booked for this lead.</p>
          </div>
          <Badge tone="accent">{lead.bookings.length}</Badge>
        </div>
        {lead.bookings.length ? (
          <div className="booking-list">
            {[...lead.bookings].reverse().map((booking) => (
              <article className="booking-item" key={booking.id}>
                <span className="booking-icon">
                  {booking.kind === 'trip' ? <Plane size={15} /> : <CalendarDays size={15} />}
                </span>
                <div className="booking-copy">
                  <div className="booking-head">
                    <strong>{booking.title}</strong>
                    <Badge tone={booking.kind === 'trip' ? 'info' : 'accent'}>
                      {booking.kind === 'trip' ? 'Trip' : 'Service'}
                    </Badge>
                    {booking.tripId ? (
                      <Badge tone="neutral">{booking.tripCode ?? 'Trip mapped'}</Badge>
                    ) : null}
                  </div>
                  <span>
                    {booking.destination || 'No destination'}
                    {booking.travellers ? ` · ${booking.travellers} travellers` : ''}
                    {booking.serviceType ? ` · ${booking.serviceType}` : ''}
                  </span>
                  <small>
                    {booking.kind === 'trip'
                      ? `${displayDate(booking.startDate)} → ${displayDate(booking.endDate)}`
                      : displayDate(booking.serviceDate)}
                    {' · '}
                    {booking.createdBy.name} · {formatDateTime(booking.createdAt)}
                  </small>
                </div>
                <strong className="booking-amount">{formatValue(booking.amount)}</strong>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<CalendarCheck size={22} />}
            title="No bookings yet"
            description="Use the form above to book a trip or a service."
          />
        )}
      </section>
    </div>
  )
}

const bookingSchema = z.object({
  title: z.string().trim().min(2, 'Give the booking a name.').max(150),
  destination: z.string().trim().max(200).optional(),
  travellers: z
    .string()
    .trim()
    .refine(
      (value) =>
        value === '' || (Number.isInteger(Number(value)) && Number(value) >= 1),
      'Enter a valid number of travellers.',
    )
    .optional(),
  startDate: z.string().trim().optional(),
  endDate: z.string().trim().optional(),
  serviceType: z.string().trim().optional(),
  serviceDate: z.string().trim().optional(),
  amount: z
    .string()
    .trim()
    .refine(
      (value) => value === '' || (Number.isFinite(Number(value)) && Number(value) >= 0),
      'Enter a valid amount.',
    )
    .optional(),
  notes: z.string().trim().max(5_000).optional(),
})
type BookingFormValues = z.infer<typeof bookingSchema>

function EditLeadModal({
  lead,
  onClose,
  onSave,
}: {
  lead: FreshLead
  onClose: () => void
  onSave: (input: UpdateFreshLeadInput) => Promise<void>
}) {
  const defaultUtm = Object.fromEntries(
    UTM_FIELDS.map((field) => [field.key, lead.leadUtmSource[field.key]]),
  ) as Record<keyof LeadUtmSource, string>

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<EditLeadFormValues>({
    resolver: zodResolver(editLeadSchema),
    defaultValues: {
      name: lead.leadInfo.name,
      phoneNumber: lead.leadInfo.phoneNumber,
      email: lead.leadInfo.email,
      destination: lead.leadInfo.destination,
      leadSourceUrl: lead.leadSource.leadSourceUrl,
      leadSourcePosition: lead.leadSource.leadSourcePosition,
      leadUtmSource: defaultUtm,
    },
  })

  const mutation = useMutation({
    mutationFn: (values: EditLeadFormValues) =>
      onSave({
        leadInfo: {
          name: values.name,
          phoneNumber: values.phoneNumber?.trim() ?? '',
          email: values.email?.trim() ?? '',
          destination: values.destination?.trim() ?? '',
        },
        leadSource: {
          leadSourceUrl: values.leadSourceUrl?.trim() ?? '',
          leadSourcePosition: values.leadSourcePosition?.trim() ?? '',
        },
        leadUtmSource: Object.fromEntries(
          UTM_FIELDS.map((field) => [
            field.key,
            values.leadUtmSource?.[field.key]?.trim() ?? '',
          ]),
        ) as Partial<LeadUtmSource>,
      }),
  })

  return (
    <Modal
      open
      size="xl"
      title="Edit lead information"
      description="Update the lead details, source, and attribution."
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={mutation.isPending}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="lead-edit-form"
            variant="primary"
            loading={mutation.isPending}
          >
            Save changes
          </Button>
        </>
      }
    >
      <form
        id="lead-edit-form"
        className="form-stack"
        onSubmit={handleSubmit((values) => mutation.mutate(values))}
      >
        {mutation.isError ? (
          <div className="form-alert">{errorMessage(mutation.error)}</div>
        ) : null}

        <div className="form-grid two-columns">
          <Field label="Name" htmlFor="lead-edit-name" error={errors.name?.message} required>
            <input id="lead-edit-name" className="input" {...register('name')} />
          </Field>
          <Field label="Destination" htmlFor="lead-edit-destination">
            <input
              id="lead-edit-destination"
              className="input"
              {...register('destination')}
            />
          </Field>
          <Field label="Phone" htmlFor="lead-edit-phone">
            <input id="lead-edit-phone" className="input" {...register('phoneNumber')} />
          </Field>
          <Field label="Email" htmlFor="lead-edit-email" error={errors.email?.message}>
            <input id="lead-edit-email" className="input" {...register('email')} />
          </Field>
        </div>

        <h3 className="lead-form-section-title">Lead source</h3>
        <div className="form-grid two-columns">
          <Field label="Source URL" htmlFor="lead-edit-source-url">
            <input
              id="lead-edit-source-url"
              className="input"
              {...register('leadSourceUrl')}
            />
          </Field>
          <Field label="Source position" htmlFor="lead-edit-source-position">
            <input
              id="lead-edit-source-position"
              className="input"
              {...register('leadSourcePosition')}
            />
          </Field>
        </div>

        <h3 className="lead-form-section-title">UTM & attribution</h3>
        <div className="form-grid three-columns">
          {UTM_FIELDS.map((field) => (
            <Field key={field.key} label={field.label} htmlFor={`lead-utm-${field.key}`}>
              <input
                id={`lead-utm-${field.key}`}
                className="input"
                {...register(`leadUtmSource.${field.key}`)}
              />
            </Field>
          ))}
        </div>
      </form>
    </Modal>
  )
}

function CreateLeadOpportunityModal({
  lead,
  onClose,
  onCreated,
}: {
  lead: FreshLead
  onClose: () => void
  onCreated: (name: string) => void
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<OpportunityFormValues>({
    resolver: zodResolver(opportunitySchema),
    defaultValues: {
      name: lead.leadInfo.destination
        ? `${lead.leadInfo.name} · ${lead.leadInfo.destination}`
        : lead.leadInfo.name,
      estimatedValue: lead.salesProfile.budget?.toString() ?? '',
      stage: 'new',
      notes: lead.salesProfile.requirements,
    },
  })
  const mutation = useMutation({
    mutationFn: (values: OpportunityFormValues) =>
      createOpportunity({
        leadId: lead.id,
        name: values.name,
        contactName: lead.leadInfo.name,
        email: lead.leadInfo.email,
        phoneNumber: lead.leadInfo.phoneNumber,
        destination: lead.leadInfo.destination,
        estimatedValue:
          values.estimatedValue && values.estimatedValue !== ''
            ? Number(values.estimatedValue)
            : null,
        stage: values.stage,
        notes: values.notes,
      }),
    onSuccess: (opportunity) => onCreated(opportunity.name),
  })

  return (
    <Modal
      open
      size="lg"
      title="Create Opportunity"
      description={`Create an opportunity against ${lead.leadInfo.name}.`}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={mutation.isPending}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="lead-opportunity-form"
            variant="primary"
            loading={mutation.isPending}
          >
            Create opportunity
          </Button>
        </>
      }
    >
      <form
        id="lead-opportunity-form"
        className="form-stack"
        onSubmit={handleSubmit((values) => mutation.mutate(values))}
      >
        {mutation.isError ? (
          <div className="form-alert">{errorMessage(mutation.error)}</div>
        ) : null}
        <div className="lead-opportunity-contact">
          <span>
            <UserCheck size={14} />
            {lead.assignedTo?.name ?? 'Salesperson not assigned'}
          </span>
          <span>
            <Phone size={14} />
            {lead.leadInfo.phoneNumber || 'No phone'}
          </span>
          <span>
            <Mail size={14} />
            {lead.leadInfo.email || 'No email'}
          </span>
        </div>
        <Field
          label="Opportunity name"
          htmlFor="lead-opp-name"
          error={errors.name?.message}
          required
        >
          <input id="lead-opp-name" className="input" {...register('name')} />
        </Field>
        <div className="form-grid two-columns">
          <Field label="Estimated value" htmlFor="lead-opp-value">
            <input
              id="lead-opp-value"
              className="input"
              inputMode="decimal"
              {...register('estimatedValue')}
            />
          </Field>
          <Field label="Stage" htmlFor="lead-opp-stage">
            <select id="lead-opp-stage" className="select" {...register('stage')}>
              {Object.entries(STAGE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="Notes" htmlFor="lead-opp-notes">
          <textarea
            id="lead-opp-notes"
            className="textarea"
            rows={3}
            {...register('notes')}
          />
        </Field>
      </form>
    </Modal>
  )
}

function DetailFact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="detail-fact">
      <span className="detail-label">{label}</span>
      <span className="detail-value">{children}</span>
    </div>
  )
}

function ActivityIcon({ channel }: { channel: LeadActivityChannel }) {
  if (channel === 'call') return <Phone size={14} />
  if (channel === 'email') return <Mail size={14} />
  if (channel === 'whatsapp') return <MessageCircle size={14} />
  if (channel === 'meeting') return <UserCheck size={14} />
  return <Clock size={14} />
}

function channelLabel(channel: LeadActivityChannel) {
  return ACTIVITY_CHANNELS.find((item) => item.value === channel)?.label ?? channel
}

function initials(lead: FreshLead) {
  return lead.leadInfo.name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}


function displayDate(value: string | null) {
  if (!value) return '—'
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime())
    ? value
    : parsed.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

