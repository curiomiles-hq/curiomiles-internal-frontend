import { Plus, X } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'

import { ApiError, errorMessage } from '@/api/client'
import {
  createTransport,
  updateTransport,
  type TransportPayload,
} from '@/api/transports'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import type { SupplyOptionRef } from '@/pages/supply/supply-option-data'
import type { Transport } from '@/pages/supply/transport-data'

type TransportFieldKey =
  | 'name'
  | 'kind'
  | 'drivenBy'
  | 'capacity'
  | 'description'
  | 'photo'

type TransportFieldErrors = Partial<Record<TransportFieldKey, string>>

const FIELD_ORDER: TransportFieldKey[] = [
  'name',
  'kind',
  'drivenBy',
  'capacity',
  'description',
  'photo',
]

const FIELD_ELEMENT_IDS: Record<TransportFieldKey, string> = {
  name: 'transport-name',
  kind: 'transport-kind',
  drivenBy: 'transport-driven-by',
  capacity: 'transport-capacity',
  description: 'transport-description',
  photo: 'transport-photo',
}

function fieldForServerError(code: string, path?: string): TransportFieldKey | null {
  const pathKey = path?.split('.')[0]
  if (pathKey === 'name') return 'name'
  if (pathKey === 'kindId' || pathKey === 'kind') return 'kind'
  if (pathKey === 'drivenById' || pathKey === 'drivenBy') return 'drivenBy'
  if (pathKey === 'capacity') return 'capacity'
  if (pathKey === 'description') return 'description'
  if (pathKey === 'photoUrl') return 'photo'

  if (code.startsWith('TRANSPORT_NAME')) return 'name'
  if (code.startsWith('TRANSPORT_KIND')) return 'kind'
  if (code.startsWith('TRANSPORT_DRIVEN_BY')) return 'drivenBy'
  if (code.startsWith('TRANSPORT_CAPACITY')) return 'capacity'
  if (code.startsWith('TRANSPORT_DESCRIPTION')) return 'description'
  if (code.startsWith('TRANSPORT_PHOTO')) return 'photo'
  return null
}

function scrollToFieldError(errors: TransportFieldErrors): void {
  const firstField = FIELD_ORDER.find((field) => errors[field])
  if (!firstField) return
  const element = document.getElementById(FIELD_ELEMENT_IDS[firstField])
  if (!element) return
  element.scrollIntoView({ block: 'center' })
  element.focus({ preventScroll: true })
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null
  return (
    <p id={id} role="alert" className="text-xs text-destructive">
      {message}
    </p>
  )
}

function mergeOptionRefs(base: SupplyOptionRef[], extra: SupplyOptionRef[]): SupplyOptionRef[] {
  const map = new Map(base.map((option) => [option.id, option]))
  for (const option of extra) {
    if (!map.has(option.id)) {
      map.set(option.id, option)
    }
  }
  return Array.from(map.values()).sort((left, right) => left.name.localeCompare(right.name))
}

interface TransportFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  transport: Transport | null
  kindOptions: SupplyOptionRef[]
  drivenByOptions: SupplyOptionRef[]
  onSaved: (transport: Transport) => void
}

export function TransportFormDialog({
  open,
  onOpenChange,
  transport,
  kindOptions,
  drivenByOptions,
  onSaved,
}: TransportFormDialogProps) {
  const kindList = mergeOptionRefs(kindOptions, transport ? [transport.kind] : [])
  const drivenByList = mergeOptionRefs(
    drivenByOptions,
    transport ? [transport.drivenBy] : [],
  )

  const [name, setName] = useState(transport?.name ?? '')
  const [kindId, setKindId] = useState(
    transport?.kind.id ?? kindList[0]?.id ?? '',
  )
  const [drivenById, setDrivenById] = useState(
    transport?.drivenBy.id ?? drivenByList[0]?.id ?? '',
  )
  const [capacity, setCapacity] = useState(transport ? String(transport.capacity) : '')
  const [description, setDescription] = useState(transport?.description ?? '')
  const [photoUrl, setPhotoUrl] = useState(transport?.photoUrl ?? '')
  const [mediaDialogOpen, setMediaDialogOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<TransportFieldErrors>({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (error) {
      document.getElementById('transport-form-alert')?.scrollIntoView({ block: 'center' })
    }
  }, [error])

  const clearFieldError = (field: TransportFieldKey) => {
    setFieldErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setFieldErrors({})

    const trimmedName = name.trim()
    const trimmedCapacity = capacity.trim()
    const trimmedDescription = description.trim()

    const errors: TransportFieldErrors = {}
    if (trimmedName.length < 2) {
      errors.name = 'Enter a transport name of at least 2 characters.'
    } else if (trimmedName.length > 120) {
      errors.name = 'Transport name must be 120 characters or fewer.'
    }
    if (!kindId) {
      errors.kind = 'Choose a transport kind.'
    }
    if (!drivenById) {
      errors.drivenBy = 'Choose a driven by option.'
    }
    if (!/^\d+$/.test(trimmedCapacity)) {
      errors.capacity = 'Enter capacity as a whole number.'
    } else {
      const parsedCapacity = Number(trimmedCapacity)
      if (parsedCapacity < 1 || parsedCapacity > 1000) {
        errors.capacity = 'Capacity must be between 1 and 1000.'
      }
    }
    if (trimmedDescription.length > 1000) {
      errors.description = 'Description must be 1000 characters or fewer.'
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      scrollToFieldError(errors)
      return
    }

    const payload: TransportPayload = {
      name: trimmedName,
      kindId,
      drivenById,
      capacity: Number(trimmedCapacity),
      description: trimmedDescription,
      photoUrl,
    }

    setSaving(true)
    try {
      const saved = transport
        ? await updateTransport(transport.id, payload)
        : await createTransport(payload)
      onSaved(saved)
    } catch (saveError) {
      if (saveError instanceof ApiError) {
        const serverErrors: TransportFieldErrors = {}
        if (saveError.code === 'VALIDATION_ERROR' && Array.isArray(saveError.details)) {
          for (const detail of saveError.details as Array<{ path?: string; message?: string }>) {
            const field = fieldForServerError(saveError.code, detail.path)
            if (field && detail.message) {
              serverErrors[field] = detail.message
            }
          }
        } else {
          const field = fieldForServerError(saveError.code)
          if (field) {
            serverErrors[field] = saveError.message
          }
        }
        if (Object.keys(serverErrors).length > 0) {
          setFieldErrors(serverErrors)
          setError(null)
          scrollToFieldError(serverErrors)
          return
        }
      }
      setError(errorMessage(saveError))
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(nextOpen) => {
          if (!saving) onOpenChange(nextOpen)
        }}
      >
        <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-2xl lg:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{transport ? 'Edit transport' : 'Add transport'}</DialogTitle>
            <DialogDescription>
              {transport
                ? 'Update the transport details and save your changes.'
                : 'Onboard a new vehicle for the transport supply.'}
            </DialogDescription>
          </DialogHeader>

          <form className="space-y-5" onSubmit={handleSubmit}>
            {error ? (
              <Alert id="transport-form-alert" variant="destructive">
                <AlertTitle>Could not save transport</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="transport-name">Transport name</Label>
                <Input
                  id="transport-name"
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value)
                    clearFieldError('name')
                  }}
                  placeholder="e.g. Himalayan Tempo Traveller"
                  aria-invalid={Boolean(fieldErrors.name) || undefined}
                  aria-describedby={
                    fieldErrors.name ? 'transport-name-error' : undefined
                  }
                />
                <FieldError id="transport-name-error" message={fieldErrors.name} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="transport-kind">Kind</Label>
                <Select
                  value={kindId}
                  onValueChange={(value) => {
                    setKindId(value)
                    clearFieldError('kind')
                  }}
                >
                  <SelectTrigger
                    id="transport-kind"
                    className="w-full"
                    aria-invalid={Boolean(fieldErrors.kind) || undefined}
                    aria-describedby={
                      fieldErrors.kind ? 'transport-kind-error' : undefined
                    }
                  >
                    <SelectValue placeholder="Select kind" />
                  </SelectTrigger>
                  <SelectContent>
                    {kindList.map((option) => (
                      <SelectItem key={option.id} value={option.id}>
                        {option.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FieldError id="transport-kind-error" message={fieldErrors.kind} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="transport-driven-by">Driven by</Label>
                <Select
                  value={drivenById}
                  onValueChange={(value) => {
                    setDrivenById(value)
                    clearFieldError('drivenBy')
                  }}
                >
                  <SelectTrigger
                    id="transport-driven-by"
                    className="w-full"
                    aria-invalid={Boolean(fieldErrors.drivenBy) || undefined}
                    aria-describedby={
                      fieldErrors.drivenBy ? 'transport-driven-by-error' : undefined
                    }
                  >
                    <SelectValue placeholder="Select driven by" />
                  </SelectTrigger>
                  <SelectContent>
                    {drivenByList.map((option) => (
                      <SelectItem key={option.id} value={option.id}>
                        {option.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FieldError
                  id="transport-driven-by-error"
                  message={fieldErrors.drivenBy}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="transport-capacity">Capacity</Label>
                <Input
                  id="transport-capacity"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={1000}
                  step={1}
                  value={capacity}
                  onChange={(event) => {
                    setCapacity(event.target.value)
                    clearFieldError('capacity')
                  }}
                  placeholder="e.g. 12"
                  aria-invalid={Boolean(fieldErrors.capacity) || undefined}
                  aria-describedby={
                    fieldErrors.capacity ? 'transport-capacity-error' : undefined
                  }
                />
                <FieldError
                  id="transport-capacity-error"
                  message={fieldErrors.capacity}
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="transport-description">Description</Label>
                <Textarea
                  id="transport-description"
                  rows={4}
                  value={description}
                  onChange={(event) => {
                    setDescription(event.target.value)
                    clearFieldError('description')
                  }}
                  placeholder="Describe seating, luggage space, routes, or included amenities..."
                  aria-invalid={Boolean(fieldErrors.description) || undefined}
                  aria-describedby={
                    fieldErrors.description ? 'transport-description-error' : undefined
                  }
                />
                <div className="flex items-start justify-between gap-3">
                  <FieldError
                    id="transport-description-error"
                    message={fieldErrors.description}
                  />
                  <span className="ml-auto text-xs text-muted-foreground">
                    {description.length}/1000
                  </span>
                </div>
              </div>

              <div className="space-y-2 sm:col-span-2">
                <Label>Photo</Label>
                <p className="text-xs text-muted-foreground">
                  Photos are selected from the media gallery.
                </p>
                <div>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setMediaDialogOpen(true)}
                  >
                    <Plus />
                    Add photo
                  </Button>
                </div>
                <FieldError id="transport-photo-error" message={fieldErrors.photo} />

                {photoUrl ? (
                  <div className="relative w-full max-w-xs overflow-hidden rounded-lg border bg-muted">
                    <img
                      src={photoUrl}
                      alt={transport?.name ?? 'Transport photo'}
                      loading="lazy"
                      className="aspect-[4/3] w-full object-cover"
                    />
                    <Button
                      type="button"
                      variant="destructive"
                      size="icon-xs"
                      className="absolute top-1.5 right-1.5"
                      onClick={() => {
                        setPhotoUrl('')
                        clearFieldError('photo')
                      }}
                      aria-label="Remove transport photo"
                    >
                      <X />
                    </Button>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">No photo added yet.</p>
                )}
              </div>
            </div>

            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline" disabled={saving}>
                  Cancel
                </Button>
              </DialogClose>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : transport ? 'Save changes' : 'Add transport'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={mediaDialogOpen} onOpenChange={setMediaDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Media gallery</DialogTitle>
            <DialogDescription>
              The media gallery and uploads are coming with the media service. Once it is
              ready, you will select or upload transport photos here.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">
                Close
              </Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
