import { useEffect, useState, type FormEvent } from 'react'

import { DestinationSearchPicker } from '@/components/supply/destination-search-picker'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  PRODUCT_TRANSFER_MODE_OPTIONS,
  type ProductItineraryTransferItem,
  type ProductTransferMode,
} from '@/pages/products/product-data'

interface TransferDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (transfer: ProductItineraryTransferItem) => void
  initial?: ProductItineraryTransferItem | null
}

export function TransferDialog({ open, onOpenChange, onSave, initial }: TransferDialogProps) {
  const [startDestination, setStartDestination] = useState<{
    id: string
    name: string
  } | null>(null)
  const [endDestination, setEndDestination] = useState<{
    id: string
    name: string
  } | null>(null)
  const [startName, setStartName] = useState('')
  const [endName, setEndName] = useState('')
  const [mode, setMode] = useState<'' | ProductTransferMode>('')
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (!open) return
    setStartDestination(
      initial
        ? { id: initial.startDestinationId, name: initial.startDestinationName }
        : null,
    )
    setEndDestination(
      initial ? { id: initial.endDestinationId, name: initial.endDestinationName } : null,
    )
    setStartName(initial?.startName ?? '')
    setEndName(initial?.endName ?? '')
    setMode(initial?.mode ?? '')
    setErrors({})
  }, [open, initial])

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    event.stopPropagation()
    const nextErrors: Record<string, string> = {}
    if (!startDestination) nextErrors.startDestination = 'Choose a start destination.'
    if (!endDestination) nextErrors.endDestination = 'Choose an end destination.'
    if (!startName.trim() || startName.trim().length > 160) {
      nextErrors.startName = 'Start name is required (max 160 characters).'
    }
    if (!endName.trim() || endName.trim().length > 160) {
      nextErrors.endName = 'End name is required (max 160 characters).'
    }
    if (!mode) nextErrors.mode = 'Choose a transfer mode.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0 || !startDestination || !endDestination || !mode) {
      return
    }
    onSave({
      type: 'transfer',
      startDestinationId: startDestination.id,
      startDestinationName: startDestination.name,
      startName: startName.trim(),
      endDestinationId: endDestination.id,
      endDestinationName: endDestination.name,
      endName: endName.trim(),
      mode,
    })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{initial ? 'Edit Transfer' : 'Add Transfer'}</DialogTitle>
          <DialogDescription>
            Choose start and end destinations from the Destination service, add the
            transfer names, and select a mode.
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={handleSubmit} noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>
                Start Destination <span className="text-destructive">*</span>
              </Label>
              <DestinationSearchPicker
                value={startDestination?.name ?? ''}
                destinationId={startDestination?.id ?? null}
                onChange={setStartDestination}
                placeholder="Search start destination"
                invalid={Boolean(errors.startDestination)}
              />
              {errors.startDestination ? (
                <p className="text-xs text-destructive">{errors.startDestination}</p>
              ) : null}
            </div>
            <div className="space-y-2">
              <Label>
                End Destination <span className="text-destructive">*</span>
              </Label>
              <DestinationSearchPicker
                value={endDestination?.name ?? ''}
                destinationId={endDestination?.id ?? null}
                onChange={setEndDestination}
                placeholder="Search end destination"
                invalid={Boolean(errors.endDestination)}
              />
              {errors.endDestination ? (
                <p className="text-xs text-destructive">{errors.endDestination}</p>
              ) : null}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="transfer-start-name">
                Start Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="transfer-start-name"
                value={startName}
                onChange={(event) => setStartName(event.target.value)}
                placeholder="e.g. Delhi Airport"
                maxLength={160}
                aria-invalid={Boolean(errors.startName) || undefined}
              />
              {errors.startName ? (
                <p className="text-xs text-destructive">{errors.startName}</p>
              ) : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="transfer-end-name">
                End Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="transfer-end-name"
                value={endName}
                onChange={(event) => setEndName(event.target.value)}
                placeholder="e.g. Kasauli Mall Road"
                maxLength={160}
                aria-invalid={Boolean(errors.endName) || undefined}
              />
              {errors.endName ? (
                <p className="text-xs text-destructive">{errors.endName}</p>
              ) : null}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="transfer-mode">
              Mode <span className="text-destructive">*</span>
            </Label>
            <Select
              value={mode || undefined}
              onValueChange={(value) => setMode(value as ProductTransferMode)}
            >
              <SelectTrigger
                id="transfer-mode"
                className="w-full"
                aria-invalid={Boolean(errors.mode) || undefined}
              >
                <SelectValue placeholder="Select mode" />
              </SelectTrigger>
              <SelectContent>
                {PRODUCT_TRANSFER_MODE_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.mode ? <p className="text-xs text-destructive">{errors.mode}</p> : null}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">{initial ? 'Save Transfer' : 'Add Transfer'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
