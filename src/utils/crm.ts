import type { LeadAgeStage, LeadStatus, LeadUtmSource } from '../api/types'

export type BadgeTone = 'success' | 'warning' | 'danger' | 'neutral' | 'info' | 'accent'

export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  fresh: 'Fresh',
  follow_up: 'Follow Up',
  lost: 'Lost',
  won: 'Won',
  unassigned: 'Unassigned',
}

export const LEAD_STATUS_TONES: Record<LeadStatus, BadgeTone> = {
  fresh: 'accent',
  follow_up: 'info',
  lost: 'danger',
  won: 'success',
  unassigned: 'neutral',
}

export const AGE_TONES: Record<LeadAgeStage, BadgeTone> = {
  fresh: 'success',
  warm: 'info',
  aging: 'warning',
  stale: 'warning',
  cold: 'danger',
}

export const UTM_FIELDS: Array<{ key: keyof LeadUtmSource; label: string }> = [
  { key: 'utmSource', label: 'UTM source' },
  { key: 'utmMedium', label: 'UTM medium' },
  { key: 'utmCampaign', label: 'UTM campaign' },
  { key: 'utmTerm', label: 'UTM term' },
  { key: 'utmId', label: 'UTM id' },
  { key: 'ad', label: 'Ad' },
  { key: 'adId', label: 'Ad id' },
  { key: 'adName', label: 'Ad name' },
  { key: 'campaignId', label: 'Campaign id' },
  { key: 'campaignName', label: 'Campaign name' },
  { key: 'campaignType', label: 'Campaign type' },
]

export function isHttpUrl(value: string): boolean {
  return /^https?:\/\//i.test(value)
}

export function formatValue(value: number | null): string {
  if (value === null) {
    return '—'
  }
  return new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(value)
}
