import { Plus, X } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'

import { createAmenity, createStay, updateStay, type StayPayload } from '@/api/stays'
import { ApiError, errorMessage } from '@/api/client'
import type { MediaAsset } from '@/api/media'
import { MediaPickerDialog } from '@/components/media/media-picker-dialog'
import { PhoneNumberField } from '@/components/phone-number-field'
import { DestinationSearchPicker } from '@/components/supply/destination-search-picker'
import { isValidPhoneNumberParts } from '@/lib/phone'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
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
import {
  PHOTO_TAGS,
  STAY_STATUSES,
  type PhotoTag,
  type Stay,
  type StayOptionRef,
  type StayOptions,
  type StayStatus,
} from '@/pages/supply/stay-data'

type StayFieldKey =
  | 'name'
  | 'destination'
  | 'location'
  | 'roomOptions'
  | 'mapPinUrl'
  | 'amenities'
  | 'vendorPocName'
  | 'vendorPocNumber'

type StayFieldErrors = Partial<Record<StayFieldKey, string>>

const FIELD_ORDER: StayFieldKey[] = [
  'name',
  'destination',
  'location',
  'roomOptions',
  'mapPinUrl',
  'amenities',
  'vendorPocName',
  'vendorPocNumber',
]

const FIELD_ELEMENT_IDS: Record<StayFieldKey, string> = {
  name: 'stay-name',
  destination: 'stay-destination',
  location: 'stay-location',
  roomOptions: 'stay-room-options',
  mapPinUrl: 'stay-map-pin',
  amenities: 'stay-custom-amenity',
  vendorPocName: 'stay-vendor-name',
  vendorPocNumber: 'stay-vendor-number',
}

function fieldForServerError(code: string, path?: string): StayFieldKey | null {
  const pathKey = path?.split('.')[0]
  if (pathKey === 'name') return 'name'
  if (pathKey === 'destination') return 'destination'
  if (pathKey === 'location') return 'location'
  if (pathKey === 'roomOptions' || pathKey === 'roomOptionIds') return 'roomOptions'
  if (pathKey === 'mapPinUrl') return 'mapPinUrl'
  if (pathKey === 'amenities' || pathKey === 'amenityIds') return 'amenities'
  if (pathKey === 'vendorPocName') return 'vendorPocName'
  if (pathKey === 'vendorPocNumber' || pathKey === 'vendorPocCountryCode') {
    return 'vendorPocNumber'
  }

  if (code.startsWith('STAY_NAME')) return 'name'
  if (code.startsWith('STAY_DESTINATION')) return 'destination'
  if (code.startsWith('STAY_LOCATION')) return 'location'
  if (code.startsWith('STAY_ROOM_OPTION')) return 'roomOptions'
  if (code.startsWith('STAY_MAP_PIN')) return 'mapPinUrl'
  if (code.startsWith('STAY_AMENIT') || code.startsWith('STAY_OPTION_NAME')) return 'amenities'
  if (code.startsWith('STAY_VENDOR_POC_NAME')) return 'vendorPocName'
  if (code.startsWith('STAY_VENDOR_POC')) return 'vendorPocNumber'
  return null
}

function scrollToFieldError(errors: StayFieldErrors): void {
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

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

function mergeOptionRefs(base: StayOptionRef[], extra: StayOptionRef[]): StayOptionRef[] {
  const map = new Map(base.map((option) => [option.id, option]))
  for (const option of extra) {
    if (!map.has(option.id)) {
      map.set(option.id, option)
    }
  }
  return Array.from(map.values()).sort((left, right) => left.name.localeCompare(right.name))
}

interface StayFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  stay: Stay | null
  options: StayOptions
  onSaved: (stay: Stay) => void
}

export function StayFormDialog({
  open,
  onOpenChange,
  stay,
  options,
  onSaved,
}: StayFormDialogProps) {
  const typeOptions = mergeOptionRefs(options.types, stay ? [stay.type] : [])
  const hotelCategoryOptions = mergeOptionRefs(
    options.hotelCategories,
    stay ? [stay.hotelCategory] : [],
  )
  const roomOptionList = mergeOptionRefs(options.roomOptions, stay?.roomOptions ?? [])

  const [name, setName] = useState(stay?.name ?? '')
  const [destinationId, setDestinationId] = useState<string | null>(
    stay?.destinationId ?? null,
  )
  const [destination, setDestination] = useState(stay?.destination ?? '')
  const [locationId, setLocationId] = useState<string | null>(
    stay?.locationId ?? null,
  )
  const [location, setLocation] = useState(stay?.location ?? '')
  const [typeId, setTypeId] = useState(stay?.type.id ?? options.types[0]?.id ?? '')
  const [hotelCategoryId, setHotelCategoryId] = useState(
    stay?.hotelCategory.id ?? options.hotelCategories[0]?.id ?? '',
  )
  const [starRating, setStarRating] = useState(String(stay?.starRating ?? 3))
  const [roomOptionIds, setRoomOptionIds] = useState<string[]>(
    stay?.roomOptions.map((option) => option.id) ?? [],
  )
  const [mapPinUrl, setMapPinUrl] = useState(stay?.mapPinUrl ?? '')
  const [amenityIds, setAmenityIds] = useState<string[]>(
    stay?.amenities.map((amenity) => amenity.id) ?? [],
  )
  const [availableAmenities, setAvailableAmenities] = useState<StayOptionRef[]>(() =>
    mergeOptionRefs(options.amenities, stay?.amenities ?? []),
  )
  const [customAmenityInput, setCustomAmenityInput] = useState('')
  const [creatingAmenity, setCreatingAmenity] = useState(false)
  const [photos, setPhotos] = useState<Stay['photos']>(stay?.photos ?? [])
  const [mediaDialogOpen, setMediaDialogOpen] = useState(false)
  const [status, setStatus] = useState<StayStatus>(stay?.status ?? 'Active')
  const [vendorPocName, setVendorPocName] = useState(stay?.vendorPocName ?? '')
  const [vendorPocCountryCode, setVendorPocCountryCode] = useState(
    stay?.vendorPocCountryCode || '+91',
  )
  const [vendorPocNumber, setVendorPocNumber] = useState(stay?.vendorPocNumber ?? '')
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<StayFieldErrors>({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (error) {
      document.getElementById('stay-form-alert')?.scrollIntoView({ block: 'center' })
    }
  }, [error])

  const clearFieldError = (field: StayFieldKey) => {
    setFieldErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  const setFieldError = (field: StayFieldKey, message: string) => {
    setFieldErrors((current) => ({ ...current, [field]: message }))
  }

  const selectedAmenityIds = new Set(amenityIds)
  const normalizedAmenityInput = customAmenityInput.trim()
  const amenitySuggestions = normalizedAmenityInput
    ? availableAmenities
        .filter(
          (option) =>
            !selectedAmenityIds.has(option.id) &&
            option.name.toLowerCase().includes(normalizedAmenityInput.toLowerCase()),
        )
        .slice(0, 6)
    : []
  const exactAmenity = normalizedAmenityInput
    ? availableAmenities.find(
        (option) => option.name.toLowerCase() === normalizedAmenityInput.toLowerCase(),
      )
    : undefined
  const canCreateAmenity = Boolean(normalizedAmenityInput) && !exactAmenity

  const toggleRoomOption = (optionId: string, checked: boolean) => {
    clearFieldError('roomOptions')
    if (checked) {
      setRoomOptionIds((current) =>
        current.includes(optionId) ? current : [...current, optionId],
      )
    } else {
      setRoomOptionIds((current) => current.filter((value) => value !== optionId))
    }
  }

  const toggleAmenity = (optionId: string, checked: boolean) => {
    clearFieldError('amenities')
    if (checked) {
      setAmenityIds((current) =>
        current.includes(optionId) ? current : [...current, optionId],
      )
    } else {
      setAmenityIds((current) => current.filter((value) => value !== optionId))
    }
  }

  const selectAmenity = (optionId: string) => {
    clearFieldError('amenities')
    setAmenityIds((current) =>
      current.includes(optionId) ? current : [...current, optionId],
    )
    setCustomAmenityInput('')
  }

  const submitAmenity = async (value: string) => {
    const trimmed = value.trim()
    if (!trimmed) return
    if (trimmed.length > 60) {
      setFieldError('amenities', 'Amenities must be 60 characters or fewer.')
      return
    }

    const existing = availableAmenities.find(
      (option) => option.name.toLowerCase() === trimmed.toLowerCase(),
    )
    if (existing) {
      selectAmenity(existing.id)
      return
    }

    setCreatingAmenity(true)
    try {
      const created = await createAmenity(trimmed)
      setAvailableAmenities((current) => mergeOptionRefs(current, [created]))
      setAmenityIds((current) =>
        current.includes(created.id) ? current : [...current, created.id],
      )
      setCustomAmenityInput('')
      clearFieldError('amenities')
    } catch (createError) {
      setFieldError('amenities', errorMessage(createError))
    } finally {
      setCreatingAmenity(false)
    }
  }

  const removePhoto = (index: number) => {
    setPhotos((current) => current.filter((_, photoIndex) => photoIndex !== index))
  }

  const addPhotos = (assets: MediaAsset[]) => {
    setPhotos((current) => {
      const existingUrls = new Set(current.map((photo) => photo.url))
      const additions = assets
        .filter((asset) => !existingUrls.has(asset.url))
        .map((asset) => ({
          url: asset.url,
          tag: 'Other' as PhotoTag,
          alt: (asset.alt || asset.title || asset.fileName).slice(0, 160),
        }))
      return [...current, ...additions]
    })
  }

  const updatePhotoTag = (index: number, tag: PhotoTag) => {
    setPhotos((current) =>
      current.map((photo, photoIndex) => (photoIndex === index ? { ...photo, tag } : photo)),
    )
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setFieldErrors({})

    const trimmedName = name.trim()
    const trimmedDestination = destination.trim()
    const trimmedLocation = location.trim()
    const trimmedMapPinUrl = mapPinUrl.trim()
    const trimmedVendorName = vendorPocName.trim()
    const trimmedVendorNumber = vendorPocNumber.trim()

    const errors: StayFieldErrors = {}
    if (trimmedName.length < 2) {
      errors.name = 'Enter a stay name of at least 2 characters.'
    } else if (trimmedName.length > 120) {
      errors.name = 'Stay name must be 120 characters or fewer.'
    }
    if (!trimmedDestination) {
      errors.destination = 'Search and select a destination.'
    } else if (trimmedDestination.length > 160) {
      errors.destination = 'Destination must be 160 characters or fewer.'
    }
    if (trimmedLocation.length > 160) {
      errors.location = 'Location must be 160 characters or fewer.'
    }
    if (roomOptionIds.length === 0) {
      errors.roomOptions = 'Select at least one room option.'
    }
    if (trimmedMapPinUrl && !isHttpUrl(trimmedMapPinUrl)) {
      errors.mapPinUrl = 'Enter a valid Map pin URL starting with http:// or https://.'
    }
    if (trimmedVendorName.length < 2) {
      errors.vendorPocName = 'Enter the vendor POC name.'
    } else if (trimmedVendorName.length > 120) {
      errors.vendorPocName = 'Vendor POC name must be 120 characters or fewer.'
    }
    if (!isValidPhoneNumberParts(vendorPocCountryCode, trimmedVendorNumber)) {
      errors.vendorPocNumber =
        'Enter a valid vendor POC phone number for the selected country code.'
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      scrollToFieldError(errors)
      return
    }

    if (!typeId || !hotelCategoryId) {
      setError('Choose a stay type and hotel category.')
      return
    }

    const payload: StayPayload = {
      name: trimmedName,
      destinationId,
      destination: trimmedDestination,
      locationId,
      location: trimmedLocation,
      typeId,
      hotelCategoryId,
      starRating: Number(starRating),
      roomOptionIds,
      mapPinUrl: trimmedMapPinUrl,
      amenityIds,
      photos,
      status,
      vendorPocName: trimmedVendorName,
      vendorPocCountryCode,
      vendorPocNumber: trimmedVendorNumber,
    }

    setSaving(true)
    try {
      const saved = stay ? await updateStay(stay.id, payload) : await createStay(payload)
      onSaved(saved)
    } catch (saveError) {
      if (saveError instanceof ApiError) {
        const serverErrors: StayFieldErrors = {}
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
        <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-4xl lg:max-w-5xl">
          <DialogHeader>
            <DialogTitle>{stay ? 'Edit stay' : 'Add stay'}</DialogTitle>
            <DialogDescription>
              {stay
                ? 'Update the stay details and save your changes.'
                : 'Onboard a new stay with rooms, amenities, photos, and vendor details.'}
            </DialogDescription>
          </DialogHeader>

          <form className="space-y-5" onSubmit={handleSubmit}>
            {error ? (
              <Alert id="stay-form-alert" variant="destructive">
                <AlertTitle>Could not save stay</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="stay-name">Name</Label>
                <Input
                  id="stay-name"
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value)
                    clearFieldError('name')
                  }}
                  placeholder="e.g. The Kasauli Pines"
                  aria-invalid={Boolean(fieldErrors.name) || undefined}
                  aria-describedby={fieldErrors.name ? 'stay-name-error' : undefined}
                />
                <FieldError id="stay-name-error" message={fieldErrors.name} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="stay-destination">Destination</Label>
                <DestinationSearchPicker
                  id="stay-destination"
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
                    fieldErrors.destination ? 'stay-destination-error' : undefined
                  }
                />
                <FieldError id="stay-destination-error" message={fieldErrors.destination} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="stay-location">Location</Label>
                <DestinationSearchPicker
                  id="stay-location"
                  value={location}
                  destinationId={locationId}
                  onChange={(selection) => {
                    setLocationId(selection?.id ?? null)
                    setLocation(selection?.name ?? '')
                    clearFieldError('location')
                  }}
                  placeholder="Search and attach location destination (optional)"
                  invalid={Boolean(fieldErrors.location)}
                  ariaDescribedBy={
                    fieldErrors.location ? 'stay-location-error' : undefined
                  }
                />
                <FieldError id="stay-location-error" message={fieldErrors.location} />
              </div>

              <div className="space-y-1.5">
                <Label>Type</Label>
                <Select value={typeId} onValueChange={setTypeId}>
                  <SelectTrigger className="w-full" aria-label="Stay type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {typeOptions.map((option) => (
                      <SelectItem key={option.id} value={option.id}>
                        {option.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Hotel category</Label>
                <Select value={hotelCategoryId} onValueChange={setHotelCategoryId}>
                  <SelectTrigger className="w-full" aria-label="Hotel category">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {hotelCategoryOptions.map((option) => (
                      <SelectItem key={option.id} value={option.id}>
                        {option.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Star rating</Label>
                <Select value={starRating} onValueChange={setStarRating}>
                  <SelectTrigger className="w-full" aria-label="Star rating">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[1, 2, 3, 4, 5].map((rating) => (
                      <SelectItem key={rating} value={String(rating)}>
                        {rating} {rating === 1 ? 'star' : 'stars'}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select
                  value={status}
                  onValueChange={(value) => setStatus(value as StayStatus)}
                >
                  <SelectTrigger className="w-full" aria-label="Status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STAY_STATUSES.map((option) => (
                      <SelectItem key={option} value={option}>
                        {option}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="stay-map-pin">Map pin URL</Label>
                <Input
                  id="stay-map-pin"
                  type="url"
                  value={mapPinUrl}
                  onChange={(event) => {
                    setMapPinUrl(event.target.value)
                    clearFieldError('mapPinUrl')
                  }}
                  placeholder="https://maps.google.com/..."
                  aria-invalid={Boolean(fieldErrors.mapPinUrl) || undefined}
                  aria-describedby={fieldErrors.mapPinUrl ? 'stay-map-pin-error' : undefined}
                />
                <FieldError id="stay-map-pin-error" message={fieldErrors.mapPinUrl} />
              </div>

              <div className="space-y-2 sm:col-span-2">
                <Label>Room options</Label>
                <div
                  id="stay-room-options"
                  tabIndex={-1}
                  className="flex flex-wrap gap-x-6 gap-y-2 rounded-md outline-none"
                  aria-describedby={
                    fieldErrors.roomOptions ? 'stay-room-options-error' : undefined
                  }
                >
                  {roomOptionList.map((option) => (
                    <label key={option.id} className="flex items-center gap-2 text-sm">
                      <Checkbox
                        checked={roomOptionIds.includes(option.id)}
                        onCheckedChange={(checked) => toggleRoomOption(option.id, checked === true)}
                      />
                      {option.name}
                    </label>
                  ))}
                </div>
                <FieldError id="stay-room-options-error" message={fieldErrors.roomOptions} />
              </div>

              <div className="space-y-3 sm:col-span-2">
                <Label>Amenities</Label>
                <div className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3">
                  {availableAmenities.map((amenity) => (
                    <label key={amenity.id} className="flex items-center gap-2 text-sm">
                      <Checkbox
                        checked={amenityIds.includes(amenity.id)}
                        onCheckedChange={(checked) => toggleAmenity(amenity.id, checked === true)}
                      />
                      {amenity.name}
                    </label>
                  ))}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="stay-custom-amenity" className="text-xs text-muted-foreground">
                    Add custom amenity
                  </Label>
                  <div className="flex gap-2">
                    <Input
                      id="stay-custom-amenity"
                      value={customAmenityInput}
                      onChange={(event) => {
                        setCustomAmenityInput(event.target.value)
                        clearFieldError('amenities')
                      }}
                      onKeyDown={(event) => {
                        if (event.key !== 'Enter') return
                        event.preventDefault()
                        void submitAmenity(normalizedAmenityInput)
                      }}
                      aria-invalid={Boolean(fieldErrors.amenities) || undefined}
                      aria-describedby={
                        fieldErrors.amenities ? 'stay-amenities-error' : undefined
                      }
                      placeholder="Search existing or create a new amenity"
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={!normalizedAmenityInput || creatingAmenity}
                      onClick={() => void submitAmenity(normalizedAmenityInput)}
                    >
                      {creatingAmenity ? 'Adding...' : 'Add'}
                    </Button>
                  </div>
                  <FieldError id="stay-amenities-error" message={fieldErrors.amenities} />

                  {normalizedAmenityInput ? (
                    <div className="flex flex-wrap gap-1.5">
                      {amenitySuggestions.map((suggestion) => (
                        <Button
                          key={suggestion.id}
                          type="button"
                          variant="outline"
                          size="xs"
                          onClick={() => selectAmenity(suggestion.id)}
                        >
                          {suggestion.name}
                        </Button>
                      ))}
                      {canCreateAmenity ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          disabled={creatingAmenity}
                          onClick={() => void submitAmenity(normalizedAmenityInput)}
                        >
                          <Plus />
                          Create &ldquo;{normalizedAmenityInput}&rdquo;
                        </Button>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="space-y-2 sm:col-span-2">
                <Label>Photos</Label>
                <p className="text-xs text-muted-foreground">
                  Photos are selected and tagged from the media gallery.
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

                {photos.length > 0 ? (
                  <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
                    {photos.map((photo, index) => (
                      <div
                        key={`${photo.url}-${index}`}
                        className="relative overflow-hidden rounded-lg border bg-muted"
                      >
                        <img
                          src={photo.url}
                          alt={photo.alt ?? photo.tag}
                          loading="lazy"
                          className="aspect-[4/3] w-full object-cover"
                        />
                        <Button
                          type="button"
                          variant="destructive"
                          size="icon-xs"
                          className="absolute top-1.5 right-1.5"
                          onClick={() => removePhoto(index)}
                          aria-label={`Remove ${photo.tag} photo`}
                        >
                          <X />
                        </Button>
                        <div className="absolute inset-x-1.5 bottom-1.5">
                          <Select
                            value={photo.tag}
                            onValueChange={(value) =>
                              updatePhotoTag(index, value as PhotoTag)
                            }
                          >
                            <SelectTrigger
                              size="sm"
                              aria-label={`Photo tag for photo ${index + 1}`}
                              className="h-6 w-full bg-background/90 px-2 text-xs backdrop-blur"
                            >
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {PHOTO_TAGS.map((tag) => (
                                <SelectItem key={tag} value={tag}>
                                  {tag}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">No photos added yet.</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="stay-vendor-name">Vendor POC name</Label>
                <Input
                  id="stay-vendor-name"
                  value={vendorPocName}
                  onChange={(event) => {
                    setVendorPocName(event.target.value)
                    clearFieldError('vendorPocName')
                  }}
                  placeholder="e.g. Rohit Thakur"
                  aria-invalid={Boolean(fieldErrors.vendorPocName) || undefined}
                  aria-describedby={
                    fieldErrors.vendorPocName ? 'stay-vendor-name-error' : undefined
                  }
                />
                <FieldError id="stay-vendor-name-error" message={fieldErrors.vendorPocName} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="stay-vendor-number">Vendor POC number</Label>
                <PhoneNumberField
                  id="stay-vendor-number"
                  countryCode={vendorPocCountryCode}
                  number={vendorPocNumber}
                  invalid={Boolean(fieldErrors.vendorPocNumber)}
                  onCountryCodeChange={(value) => {
                    setVendorPocCountryCode(value)
                    clearFieldError('vendorPocNumber')
                  }}
                  onNumberChange={(value) => {
                    setVendorPocNumber(value)
                    clearFieldError('vendorPocNumber')
                  }}
                />
                <FieldError
                  id="stay-vendor-number-error"
                  message={fieldErrors.vendorPocNumber}
                />
              </div>
            </div>

            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline" disabled={saving}>
                  Cancel
                </Button>
              </DialogClose>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : stay ? 'Save changes' : 'Add stay'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <MediaPickerDialog
        open={mediaDialogOpen}
        onOpenChange={setMediaDialogOpen}
        onSelect={addPhotos}
        multiple
        title="Choose stay photos"
        description="Pick a folder and select images, or upload new images. You can tag each photo after adding it."
      />
    </>
  )
}
