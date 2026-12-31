import { cn } from '@/lib/utils'

export type DraftSaveState = 'idle' | 'saving' | 'saved' | 'local' | 'error'

interface ProductDraftStatusProps {
  state: DraftSaveState
  errorMessage?: string | null
  className?: string
}

const LABELS: Record<Exclude<DraftSaveState, 'idle'>, string> = {
  saving: 'Saving draft…',
  saved: 'Draft saved',
  local: 'Unsaved changes kept locally',
  error: 'Draft save failed',
}

export function ProductDraftStatus({
  state,
  errorMessage,
  className,
}: ProductDraftStatusProps) {
  if (state === 'idle') return null
  return (
    <span
      role="status"
      title={errorMessage ?? undefined}
      className={cn(
        'text-xs',
        state === 'error' ? 'text-destructive' : 'text-muted-foreground',
        className,
      )}
    >
      {LABELS[state]}
    </span>
  )
}
