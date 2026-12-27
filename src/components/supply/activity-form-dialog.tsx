import { Plus, X } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'

import { ApiError, errorMessage } from '@/api/client'
import { DestinationSearchPicker } from '@/components/supply/destination-search-picker'
import {
  createActivity,
  updateActivity,
  type ActivityPayload,
} from '@/api/activities'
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
import { ACTIVITY_DURATION_OPTIONS, type Activity } from '@/pages/supply/activity-data'
import type { SupplyOptionRef } from '@/pages/supply/supply-option-data'

type ActivityFieldKey =
  | 'name'
  | 'destination'
  | 'category'
  | 'startLocation'
  | 'endLocation'
  | 'duration'
  | 'description'
  | 'photos'

type ActivityFieldErrors = Partial<Record<ActivityFieldKey, string>>

const FIELD_ORDER: ActivityFieldKey[] = [
  'name',
  'destination',
  'category',
  'startLocation',
  'endLocation',
  'duration',
  'description',
  'photos',
]

const FIELD_ELEMENT_IDS: Record<ActivityFieldKey, string> = {
  name: 'activity-name',
  destination: 'activity-destination',
  category: 'activity-category',
  startLocation: 'activity-start-location',
  endLocation: 'activity-end-location',
  duration: 'activity-duration',
  description: 'activity-description',
  photos: 'activity-photos',
}

function fieldForServerError(code: string, path?: string): ActivityFieldKey | null {
  const pathKey = path?.split('.')[0]
  if (pathKey === 'name') return 'name'
  if (pathKey === 'destination') return 'destination'
  if (pathKey === 'categoryId' || pathKey === 'category') return 'category'
  if (pathKey === 'startLocation') return 'startLocation'
  if (pathKey === 'endLocation') return 'endLocation'
  if (pathKey === 'durationMinutes') return 'duration'
  if (pathKey === 'description') return 'description'
  if (pathKey === 'photos') return 'photos'

  if (code.startsWith('ACTIVITY_NAME')) return 'name'
  if (code.startsWith('ACTIVITY_DESTINATION')) return 'destination'
  if (code.startsWith('ACTIVITY_CATEGORY')) return 'category'
  if (code.startsWith('ACTIVITY_START_LOCATION')) return 'startLocation'
  if (code.startsWith('ACTIVITY_END_LOCATION')) return 'endLocation'
  if (code.startsWith('ACTIVITY_DURATION')) return 'duration'
  if (code.startsWith('ACTIVITY_DESCRIPTION')) return 'description'
  if (code.startsWith('ACTIVITY_PHOTO')) return 'photos'
  return null
}

function scrollToFieldError(errors: ActivityFieldErrors): void {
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

interface ActivityFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  activity: Activity | null
  categoryOptions: SupplyOptionRef[]
  onSaved: (activity: Activity) => void
}

export function ActivityFormDialog({
  open,
  onOpenChange,
  activity,
  categoryOptions,
  onSaved,
}: ActivityFormDialogProps) {
  const categoryList = mergeOptionRefs(
    categoryOptions,
    activity ? [activity.category] : [],
  )

  const [name, setName] = useState(activity?.name ?? '')
  const [destinationId, setDestinationId] = useState<string | null>(
    activity?.destinationId ?? null,
  )
  const [destination, setDestination] = useState(activity?.destination ?? '')
  const [categoryId, setCategoryId] = useState(
    activity?.category.id ?? categoryList[0]?.id ?? '',
  )
  const [startLocationId, setStartLocationId] = useState<string | null>(
    activity?.startLocationId ?? null,
  )
  const [startLocation, setStartLocation] = useState(activity?.startLocation ?? '')
  const [endLocationId, setEndLocationId] = useState<string | null>(
    activity?.endLocationId ?? null,
  )
  const [endLocation, setEndLocation] = useState(activity?.endLocation ?? '')
  const [duration, setDuration] = useState(
    String(activity?.durationMinutes ?? 480),
  )
  const [description, setDescription] = useState(activity?.description ?? '')
  const [photos, setPhotos] = useState<string[]>(activity?.photos ?? [])
  const [mediaDialogOpen, setMediaDialogOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<ActivityFieldErrors>({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (error) {
      document.getElementById('activity-form-alert')?.scrollIntoView({ block: 'center' })
    }
  }, [error])

  const clearFieldError = (field: ActivityFieldKey) => {
    setFieldErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  const removePhoto = (index: number) => {
    setPhotos((current) => current.filter((_, photoIndex) => photoIndex !== index))
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setFieldErrors({})

    const trimmedName = name.trim()
    const trimmedDestination = destination.trim()
    const trimmedStart = startLocation.trim()
    const trimmedEnd = endLocation.trim()
    const trimmedDescription = description.trim()

    const errors: ActivityFieldErrors = {}
    if (trimmedName.length < 2) {
      errors.name = 'Enter an activity name of at least 2 characters.'
    } else if (trimmedName.length > 120) {
      errors.name = 'Activity name must be 120 characters or fewer.'
    }
    if (!trimmedDestination) {
      errors.destination = 'Search and select a destination.'
    } else if (trimmedDestination.length > 160) {
      errors.destination = 'Destination must be 160 characters or fewer.'
    }
    if (!categoryId) {
      errors.category = 'Choose an activity category.'
    }
    if (!trimmedStart) {
      errors.startLocation = 'Search and select a start location destination.'
    } else if (trimmedStart.length > 160) {
      errors.startLocation = 'Start location must be 160 characters or fewer.'
    }
    if (!trimmedEnd) {
      errors.endLocation = 'Search and select an end location destination.'
    } else if (trimmedEnd.length > 160) {
      errors.endLocation = 'End location must be 160 characters or fewer.'
    }
    if (trimmedDescription.length > 1000) {
      errors.description = 'Description must be 1000 characters or fewer.'
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      scrollToFieldError(errors)
      return
    }

    const payload: ActivityPayload = {
      name: trimmedName,
      destinationId,
      destination: trimmedDestination,
      categoryId,
      startLocationId,
      startLocation: trimmedStart,
      endLocationId,
      endLocation: trimmedEnd,
      durationMinutes: Number(duration),
      description: trimmedDescription,
      photos,
    }

    setSaving(true)
    try {
      const saved = activity
        ? await updateActivity(activity.id, payload)
        : await createActivity(payload)
      onSaved(saved)
    } catch (saveError) {
      if (saveError instanceof ApiError) {
        const serverErrors: ActivityFieldErrors = {}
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
        <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-3xl lg:max-w-4xl">
          <DialogHeader>
            <DialogTitle>{activity ? 'Edit activity' : 'Add activity'}</DialogTitle>
            <DialogDescription>
              {activity
                ? 'Update the activity details and save your changes.'
                : 'Onboard a new activity for the supply catalogue.'}
            </DialogDescription>
          </DialogHeader>

          <form className="space-y-5" onSubmit={handleSubmit}>
            {error ? (
              <Alert id="activity-form-alert" variant="destructive">
                <AlertTitle>Could not save activity</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="activity-name">Name</Label>
                <Input
                  id="activity-name"
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value)
                    clearFieldError('name')
                  }}
                  placeholder="e.g. Kasauli Heritage Walk"
                  aria-invalid={Boolean(fieldErrors.name) || undefined}
                  aria-describedby={fieldErrors.name ? 'activity-name-error' : undefined}
                />
                <FieldError id="activity-name-error" message={fieldErrors.name} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="activity-destination">Destination</Label>
                <DestinationSearchPicker
                  id="activity-destination"
                  value={destination}
                  destinationId={destinationId}
                  onChange={(selection) => {
                    setDestinationId(selection?.id ?? null)
                    setDestination(selection?.name ?? '')
                    clearFieldError('destination')
                  }}
                  placeholder="Search and attach destination"
                  invalid={Boolean(fieldErrors.destination)}
                  ariaDescribedBy={
                    fieldErrors.destination ? 'activity-destination-error' : undefined
                  }
                />
                <FieldError
                  id="activity-destination-error"
                  message={fieldErrors.destination}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="activity-category">Category</Label>
                <Select
                  value={categoryId}
                  onValueChange={(value) => {
                    setCategoryId(value)
                    clearFieldError('category')
                  }}
                >
                  <SelectTrigger
                    id="activity-category"
                    className="w-full"
                    aria-invalid={Boolean(fieldErrors.category) || undefined}
                    aria-describedby={
                      fieldErrors.category ? 'activity-category-error' : undefined
                    }
                  >
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categoryList.map((option) => (
                      <SelectItem key={option.id} value={option.id}>
                        {option.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FieldError
                  id="activity-category-error"
                  message={fieldErrors.category}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="activity-start-location">Start location</Label>
                <DestinationSearchPicker
                  id="activity-start-location"
                  value={startLocation}
                  destinationId={startLocationId}
                  onChange={(selection) => {
                    setStartLocationId(selection?.id ?? null)
                    setStartLocation(selection?.name ?? '')
                    clearFieldError('startLocation')
                  }}
                  placeholder="Search and attach start location destination"
                  invalid={Boolean(fieldErrors.startLocation)}
                  ariaDescribedBy={
                    fieldErrors.startLocation ? 'activity-start-location-error' : undefined
                  }
                />
                <FieldError
                  id="activity-start-location-error"
                  message={fieldErrors.startLocation}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="activity-end-location">End location</Label>
                <DestinationSearchPicker
                  id="activity-end-location"
                  value={endLocation}
                  destinationId={endLocationId}
                  onChange={(selection) => {
                    setEndLocationId(selection?.id ?? null)
                    setEndLocation(selection?.name ?? '')
                    clearFieldError('endLocation')
                  }}
                  placeholder="Search and attach end location destination"
                  invalid={Boolean(fieldErrors.endLocation)}
                  ariaDescribedBy={
                    fieldErrors.endLocation ? 'activity-end-location-error' : undefined
                  }
                />
                <FieldError
                  id="activity-end-location-error"
                  message={fieldErrors.endLocation}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="activity-duration">Duration</Label>
                <Select
                  value={duration}
                  onValueChange={(value) => {
                    setDuration(value)
                    clearFieldError('duration')
                  }}
                >
                  <SelectTrigger
                    id="activity-duration"
                    className="w-full"
                    aria-invalid={Boolean(fieldErrors.duration) || undefined}
                    aria-describedby={
                      fieldErrors.duration ? 'activity-duration-error' : undefined
                    }
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ACTIVITY_DURATION_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={String(option.value)}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FieldError
                  id="activity-duration-error"
                  message={fieldErrors.duration}
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="activity-description">Description</Label>
                <Textarea
                  id="activity-description"
                  rows={4}
                  value={description}
                  onChange={(event) => {
                    setDescription(event.target.value)
                    clearFieldError('description')
                  }}
                  placeholder="Describe the experience, inclusions, and what travellers should expect..."
                  aria-invalid={Boolean(fieldErrors.description) || undefined}
                  aria-describedby={
                    fieldErrors.description ? 'activity-description-error' : undefined
                  }
                />
                <div className="flex items-start justify-between gap-3">
                  <FieldError
                    id="activity-description-error"
                    message={fieldErrors.description}
                  />
                  <span className="ml-auto text-xs text-muted-foreground">
                    {description.length}/1000
                  </span>
                </div>
              </div>

              <div className="space-y-2 sm:col-span-2">
                <Label>Photos</Label>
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
                <FieldError id="activity-photos-error" message={fieldErrors.photos} />

                {photos.length > 0 ? (
                  <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
                    {photos.map((photo, index) => (
                      <div
                        key={`${photo}-${index}`}
                        className="relative overflow-hidden rounded-lg border bg-muted"
                      >
                        <img
                          src={photo}
                          alt={`Activity photo ${index + 1}`}
                          loading="lazy"
                          className="aspect-[4/3] w-full object-cover"
                        />
                        <Button
                          type="button"
                          variant="destructive"
                          size="icon-xs"
                          className="absolute top-1.5 right-1.5"
                          onClick={() => removePhoto(index)}
                          aria-label={`Remove photo ${index + 1}`}
                        >
                          <X />
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">No photos added yet.</p>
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
                {saving ? 'Saving...' : activity ? 'Save changes' : 'Add activity'}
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
              ready, you will select or upload activity photos here.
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
