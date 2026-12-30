const DRAFT_PREFIX = 'curiomiles:product-draft'

export function productDraftKey(
  productId: string,
  step: 'packages' | 'itinerary' | 'inclusion-exclusion-faq' | 'media' | 'details',
): string {
  return `${DRAFT_PREFIX}:${productId}:${step}`
}

export function readProductDraft<T>(key: string): T | null {
  try {
    const raw = window.sessionStorage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw) as { value?: unknown } | null
    if (!parsed || typeof parsed !== 'object' || !('value' in parsed)) return null
    return parsed.value as T
  } catch {
    return null
  }
}

export function writeProductDraft<T>(key: string, value: T): void {
  try {
    window.sessionStorage.setItem(
      key,
      JSON.stringify({ value, savedAt: Date.now() }),
    )
  } catch {
    // Session storage may be blocked; autosave to the backend remains the source of truth.
  }
}

export function clearProductDraft(key: string): void {
  try {
    window.sessionStorage.removeItem(key)
  } catch {
    // Ignore storage errors.
  }
}
