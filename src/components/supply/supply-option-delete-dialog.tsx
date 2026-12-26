import { useEffect, useState } from 'react'

import { errorMessage } from '@/api/client'
import { deleteSupplyOption } from '@/api/supply-options'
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
import type { SupplyOptionRef } from '@/pages/supply/supply-option-data'

interface SupplyOptionDeleteDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  option: SupplyOptionRef
  categoryLabel: string
  onDeleted: (id: string) => void
}

export function SupplyOptionDeleteDialog({
  open,
  onOpenChange,
  option,
  categoryLabel,
  onDeleted,
}: SupplyOptionDeleteDialogProps) {
  const [error, setError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    if (error) {
      document.getElementById('supply-option-delete-alert')?.scrollIntoView({
        block: 'center',
      })
    }
  }, [error])

  const handleDelete = async () => {
    setError(null)
    setDeleting(true)
    try {
      await deleteSupplyOption(option.id)
      onDeleted(option.id)
    } catch (deleteError) {
      setError(errorMessage(deleteError))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!deleting) onOpenChange(nextOpen)
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Delete option</DialogTitle>
          <DialogDescription>
            Delete &ldquo;{option.name}&rdquo; from {categoryLabel.toLowerCase()}? Options
            currently used by a stay, transport, or activity cannot be deleted.
          </DialogDescription>
        </DialogHeader>

        {error ? (
          <Alert id="supply-option-delete-alert" variant="destructive">
            <AlertTitle>Could not delete option</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline" disabled={deleting}>
              Cancel
            </Button>
          </DialogClose>
          <Button
            type="button"
            variant="destructive"
            disabled={deleting}
            onClick={() => void handleDelete()}
          >
            {deleting ? 'Deleting...' : 'Delete'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
