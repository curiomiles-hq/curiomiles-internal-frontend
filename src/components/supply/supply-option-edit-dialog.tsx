import { useEffect, useState, type FormEvent } from 'react'

import { ApiError, errorMessage } from '@/api/client'
import { updateSupplyOption } from '@/api/supply-options'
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
import type { SupplyOptionItem, SupplyOptionRef } from '@/pages/supply/supply-option-data'

interface SupplyOptionEditDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  option: SupplyOptionRef
  categoryLabel: string
  onSaved: (option: SupplyOptionItem) => void
}

export function SupplyOptionEditDialog({
  open,
  onOpenChange,
  option,
  categoryLabel,
  onSaved,
}: SupplyOptionEditDialogProps) {
  const [name, setName] = useState(option.name)
  const [error, setError] = useState<string | null>(null)
  const [fieldError, setFieldError] = useState<string | undefined>()
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (error) {
      document.getElementById('supply-option-edit-alert')?.scrollIntoView({ block: 'center' })
    }
  }, [error])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setFieldError(undefined)

    const trimmed = name.trim()
    if (!trimmed) {
      setFieldError('Enter an option name.')
      return
    }
    if (trimmed.length > 60) {
      setFieldError('Option name must be 60 characters or fewer.')
      return
    }
    if (trimmed === option.name) {
      onOpenChange(false)
      return
    }

    setSaving(true)
    try {
      const saved = await updateSupplyOption(option.id, trimmed)
      onSaved(saved)
    } catch (saveError) {
      if (saveError instanceof ApiError && saveError.code === 'SUPPLY_OPTION_NAME_INVALID') {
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
          <DialogTitle>Edit option</DialogTitle>
          <DialogDescription>
            Rename this {categoryLabel.toLowerCase()} option. Records using it will show the new
            name.
          </DialogDescription>
        </DialogHeader>

        <form className="space-y-4" onSubmit={handleSubmit}>
          {error ? (
            <Alert id="supply-option-edit-alert" variant="destructive">
              <AlertTitle>Could not update option</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="supply-option-edit-name">Option name</Label>
            <Input
              id="supply-option-edit-name"
              value={name}
              onChange={(event) => {
                setName(event.target.value)
                setFieldError(undefined)
              }}
              autoFocus
              aria-invalid={Boolean(fieldError) || undefined}
              aria-describedby={fieldError ? 'supply-option-edit-name-error' : undefined}
            />
            {fieldError ? (
              <p id="supply-option-edit-name-error" role="alert" className="text-xs text-destructive">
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
