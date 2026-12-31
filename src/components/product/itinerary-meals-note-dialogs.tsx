import { useEffect, useState, type FormEvent } from 'react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'

interface NoteDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (note: string) => void
  initialNote?: string
}

export function NoteDialog({ open, onOpenChange, onSave, initialNote }: NoteDialogProps) {
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setNote(initialNote ?? '')
    setError(null)
  }, [open, initialNote])

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    event.stopPropagation()
    const trimmed = note.trim()
    if (!trimmed || trimmed.length > 500) {
      setError('Note is required (max 500 characters).')
      return
    }
    onSave(trimmed)
    onOpenChange(false)
  }

  const editing = initialNote !== undefined

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{editing ? 'Edit Note' : 'Add Note'}</DialogTitle>
          <DialogDescription>
            {editing
              ? 'Update this note message for this day and tier.'
              : 'Add a note message for this day and tier. You can reorder notes afterwards.'}
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-3" onSubmit={handleSubmit} noValidate>
          <Textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Write a note..."
            rows={3}
            maxLength={500}
            aria-label="Note message"
            aria-invalid={Boolean(error) || undefined}
          />
          {error ? <p className="text-xs text-destructive">{error}</p> : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">{editing ? 'Save Note' : 'Add Note'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
