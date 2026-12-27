import { useEffect, useState, type FormEvent } from 'react'

import { ApiError, errorMessage } from '@/api/client'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface NameEditDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  label: string
  initialName: string
  inputIdPrefix: string
  onSubmit: (name: string) => Promise<void>
}

export function NameEditDialog({
  open,
  onOpenChange,
  title,
  description,
  label,
  initialName,
  inputIdPrefix,
  onSubmit,
}: NameEditDialogProps) {
  const [name, setName] = useState(initialName)
  const [error, setError] = useState<string | null>(null)
  const [fieldError, setFieldError] = useState<string | undefined>()
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (error) {
      document.getElementById(`${inputIdPrefix}-alert`)?.scrollIntoView({ block: 'center' })
    }
  }, [error, inputIdPrefix])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setFieldError(undefined)

    const trimmed = name.trim()
    if (!trimmed) {
      setFieldError(`Enter a ${label.toLowerCase()} name.`)
      return
    }
    if (trimmed.length > 60) {
      setFieldError(`${label} name must be 60 characters or fewer.`)
      return
    }
    if (trimmed === initialName) {
      onOpenChange(false)
      return
    }

    setSaving(true)
    try {
      await onSubmit(trimmed)
    } catch (saveError) {
      if (
        saveError instanceof ApiError &&
        (saveError.code.endsWith('_NAME_INVALID') || saveError.code === 'VALIDATION_ERROR')
      ) {
        setFieldError(saveError.message)
        return
      }
      setError(errorMessage(saveError))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!saving) onOpenChange(nextOpen)
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <form className="space-y-4" onSubmit={handleSubmit}>
          {error ? (
            <Alert id={`${inputIdPrefix}-alert`} variant="destructive">
              <AlertTitle>Could not save</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor={`${inputIdPrefix}-name`}>{label} name</Label>
            <Input
              id={`${inputIdPrefix}-name`}
              value={name}
              onChange={(event) => {
                setName(event.target.value)
                setFieldError(undefined)
              }}
              autoFocus
              aria-invalid={Boolean(fieldError) || undefined}
              aria-describedby={fieldError ? `${inputIdPrefix}-name-error` : undefined}
            />
            {fieldError ? (
              <p
                id={`${inputIdPrefix}-name-error`}
                role="alert"
                className="text-xs text-destructive"
              >
                {fieldError}
              </p>
            ) : null}
          </div>

          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={saving}>
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save changes'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
