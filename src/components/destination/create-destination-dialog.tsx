import {
  ArrowLeft,
  Check,
  ImagePlus,
  MapPin,
  Plus,
  Search,
  Trash2,
} from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'

import { errorMessage } from '@/api/client'
import type { MediaAsset } from '@/api/media'
import { listCountries, searchGeo } from '@/api/geo'
import { MediaPickerDialog } from '@/components/media/media-picker-dialog'
import {
  createDestination,
  searchDestinations,
  updateDestination,
} from '@/api/destinations'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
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
import { Textarea } from '@/components/ui/textarea'
import type {
  Country,
  Destination,
  DestinationCategory,
  DestinationPayload,
  GeoPlaceSearchItem,
  GeoPlaceSummary,
} from '@/pages/destination/destination-data'
import { DestinationMap } from './destination-map'

interface CreateDestinationDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  categories: DestinationCategory[]
  destination?: Destination | null
  onSaved: (destination: Destination) => void
}

function parseList(value: string): string[] {
  return Array.from(
    new Set(
      value
        .split(/[\n,]/)
        .map((item) => item.trim())
        .filter(Boolean),
    ),
  )
}

function splitTags(value: string): string[] {
  return Array.from(
    new Set(
      value
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
    ),
  )
}

function coordsFromSummary(place: GeoPlaceSummary) {
  return { latitude: place.latitude, longitude: place.longitude }
}

export function CreateDestinationDialog({
  open,
  onOpenChange,
  categories,
  destination = null,
  onSaved,
}: CreateDestinationDialogProps) {
  const editing = Boolean(destination)
  const [step, setStep] = useState<1 | 2>(editing ? 2 : 1)
  const [countries, setCountries] = useState<Country[]>([])
  const [countriesLoaded, setCountriesLoaded] = useState(false)

  const [placeQuery, setPlaceQuery] = useState('')
  const [placeResults, setPlaceResults] = useState<GeoPlaceSearchItem[]>([])
  const [placeSearching, setPlaceSearching] = useState(false)
  const [placeSearchError, setPlaceSearchError] = useState<string | null>(null)
  const [selectedPlace, setSelectedPlace] = useState<GeoPlaceSummary | null>(
    null,
  )
  const [creatingInternalPlace, setCreatingInternalPlace] = useState(false)

  const [name, setName] = useState('')
  const [shortDescription, setShortDescription] = useState('')
  const [fullDescription, setFullDescription] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [subcategoryId, setSubcategoryId] = useState('')
  const [tagsText, setTagsText] = useState('')
  const [countryCode, setCountryCode] = useState('IN')
  const [admin1Code, setAdmin1Code] = useState('')
  const [admin1Name, setAdmin1Name] = useState('')
  const [admin2Code, setAdmin2Code] = useState('')
  const [admin2Name, setAdmin2Name] = useState('')
  const [cityName, setCityName] = useState('')
  const [latitude, setLatitude] = useState('')
  const [longitude, setLongitude] = useState('')
  const [address, setAddress] = useState('')
  const [sourceType, setSourceType] = useState<
    'geonames' | 'internal' | 'external'
  >('internal')
  const [externalReference, setExternalReference] = useState('')
  const [images, setImages] = useState<Array<{ url: string; alt: string }>>([])
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false)
  const [highlightsText, setHighlightsText] = useState('')
  const [bestTimeToVisit, setBestTimeToVisit] = useState('')
  const [notes, setNotes] = useState('')
  const [status, setStatus] = useState<'draft' | 'pending_review'>('draft')

  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [duplicateCandidates, setDuplicateCandidates] = useState<Destination[]>(
    [],
  )
  const [duplicateChecking, setDuplicateChecking] = useState(false)

  useEffect(() => {
    if (!open) return
    const controller = new AbortController()
    listCountries({ page: 1, limit: 500 }, controller.signal)
      .then((result) => {
        setCountries(result.data)
        setCountriesLoaded(true)
      })
      .catch(() => {
        setCountriesLoaded(true)
      })
    return () => controller.abort()
  }, [open])

  useEffect(() => {
    if (!open) return
    setError(null)
    setFieldErrors({})
    setDuplicateCandidates([])
    setPlaceQuery('')
    setPlaceResults([])
    setPlaceSearchError(null)
    setSelectedPlace(null)
    setCreatingInternalPlace(false)
    setMediaPickerOpen(false)
    if (destination) {
      setStep(2)
      setName(destination.name)
      setShortDescription(destination.shortDescription)
      setFullDescription(destination.fullDescription)
      setCategoryId(destination.categoryId)
      setSubcategoryId(destination.subcategoryId)
      setTagsText(destination.tags.join(', '))
      setCountryCode(destination.countryCode)
      setAdmin1Code(destination.admin1Code)
      setAdmin1Name(destination.admin1Name)
      setAdmin2Code(destination.admin2Code)
      setAdmin2Name(destination.admin2Name)
      setCityName(destination.cityName)
      setLatitude(String(destination.latitude))
      setLongitude(String(destination.longitude))
      setAddress(destination.address)
      setSourceType(destination.sourceType)
      setExternalReference(destination.externalReference)
      setImages(destination.images)
      setHighlightsText(destination.highlights.join('\n'))
      setBestTimeToVisit(destination.bestTimeToVisit)
      setNotes(destination.notes)
      setStatus(
        destination.status === 'pending_review' ? 'pending_review' : 'draft',
      )
      setSelectedPlace(destination.geoPlace)
    } else {
      setStep(1)
      setName('')
      setShortDescription('')
      setFullDescription('')
      setCategoryId(categories.find((item) => item.isActive)?.id ?? '')
      setSubcategoryId('')
      setTagsText('')
      setCountryCode('IN')
      setAdmin1Code('')
      setAdmin1Name('')
      setAdmin2Code('')
      setAdmin2Name('')
      setCityName('')
      setLatitude('')
      setLongitude('')
      setAddress('')
      setSourceType('internal')
      setExternalReference('')
      setImages([])
      setHighlightsText('')
      setBestTimeToVisit('')
      setNotes('')
      setStatus('draft')
    }
  }, [categories, destination, open])

  useEffect(() => {
    if (!open || step !== 1) return
    const query = placeQuery.trim()
    if (query.length < 2) {
      setPlaceResults([])
      return
    }
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      setPlaceSearching(true)
      setPlaceSearchError(null)
      searchGeo({ q: query, limit: 12 }, controller.signal)
        .then((result) => setPlaceResults(result.data))
        .catch((searchError: unknown) => {
          if (
            searchError instanceof DOMException &&
            searchError.name === 'AbortError'
          )
            return
          setPlaceSearchError(errorMessage(searchError))
        })
        .finally(() => setPlaceSearching(false))
    }, 250)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [placeQuery, open, step])

  useEffect(() => {
    if (!open || step !== 2) return
    const query = name.trim()
    if (query.length < 2) {
      setDuplicateCandidates([])
      return
    }
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      setDuplicateChecking(true)
      searchDestinations({ q: query, countryCode, limit: 5 }, controller.signal)
        .then((result) => {
          setDuplicateCandidates(
            result.data.filter((item) => item.id !== destination?.id),
          )
        })
        .catch(() => undefined)
        .finally(() => setDuplicateChecking(false))
    }, 300)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [countryCode, destination?.id, name, open, step])

  const activeCategories = useMemo(
    () =>
      categories.filter(
        (category) =>
          category.isActive ||
          category.id === destination?.categoryId ||
          category.id === destination?.subcategoryId,
      ),
    [categories, destination?.categoryId, destination?.subcategoryId],
  )
  const topLevelCategories = activeCategories.filter(
    (category) => !category.parentId,
  )
  const subcategories = activeCategories.filter(
    (category) => category.parentId === categoryId,
  )

  const mapPicked = useMemo(() => {
    const lat = Number(latitude)
    const lng = Number(longitude)
    if (
      !latitude.trim() ||
      !longitude.trim() ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lng)
    ) {
      return null
    }
    return { latitude: lat, longitude: lng }
  }, [latitude, longitude])

  const applySelectedPlace = (place: GeoPlaceSummary) => {
    setSelectedPlace(place)
    setCreatingInternalPlace(false)
    setCountryCode(place.countryCode)
    setAdmin1Code(place.admin1Code)
    setAdmin1Name(place.admin1Name)
    setAdmin2Code(place.admin2Code)
    setAdmin2Name(place.admin2Name)
    if (place.featureClass === 'P') setCityName(place.name)
    setLatitude(String(place.latitude))
    setLongitude(String(place.longitude))
    setSourceType('geonames')
    if (!name.trim()) setName(place.name)
  }

  const handleContinueWithPlace = () => {
    if (!selectedPlace) return
    applySelectedPlace(selectedPlace)
    setStep(2)
  }

  const handleCreateNewPlace = () => {
    setSelectedPlace(null)
    setCreatingInternalPlace(true)
    setSourceType('internal')
    setStep(2)
  }

  const handleBack = () => {
    if (editing) return
    setStep(1)
  }

  const addImages = (assets: MediaAsset[]) => {
    setImages((current) => {
      const existingUrls = new Set(current.map((image) => image.url))
      const additions = assets
        .filter((asset) => !existingUrls.has(asset.url))
        .map((asset) => ({
          url: asset.url,
          alt: (asset.alt || asset.title || asset.fileName).slice(0, 160),
        }))
      return [...current, ...additions]
    })
    clearFieldError('image')
  }

  const clearFieldError = (field: string) => {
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
    const errors: Record<string, string> = {}
    if (name.trim().length < 2 || name.trim().length > 160) {
      errors.name = 'Destination name must be between 2 and 160 characters.'
    }
    if (!categoryId) errors.categoryId = 'Choose a category.'
    if (!countryCode.trim()) errors.countryCode = 'Choose a country.'
    const lat = Number(latitude)
    const lng = Number(longitude)
    if (!latitude.trim() || !Number.isFinite(lat) || lat < -90 || lat > 90) {
      errors.latitude = 'Enter a latitude between -90 and 90.'
    }
    if (!longitude.trim() || !Number.isFinite(lng) || lng < -180 || lng > 180) {
      errors.longitude = 'Enter a longitude between -180 and 180.'
    }
    if (sourceType === 'external' && !externalReference.trim()) {
      errors.externalReference = 'Enter the external reference.'
    }
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      document
        .getElementById('destination-form-alert')
        ?.scrollIntoView({ block: 'center' })
      return
    }

    const payload: DestinationPayload = {
      name: name.trim(),
      shortDescription: shortDescription.trim(),
      fullDescription: fullDescription.trim(),
      categoryId,
      subcategoryId: subcategoryId || undefined,
      tags: splitTags(tagsText),
      countryCode,
      admin1Code: admin1Code.trim(),
      admin1Name: admin1Name.trim(),
      admin2Code: admin2Code.trim(),
      admin2Name: admin2Name.trim(),
      cityName: cityName.trim(),
      latitude: lat,
      longitude: lng,
      address: address.trim(),
      geoPlaceId: selectedPlace?.id ?? null,
      sourceType: selectedPlace
        ? 'geonames'
        : sourceType === 'external'
          ? 'external'
          : 'internal',
      externalReference: externalReference.trim(),
      images,
      highlights: parseList(highlightsText),
      bestTimeToVisit: bestTimeToVisit.trim(),
      notes: notes.trim(),
      ...(editing ? {} : { status }),
    }

    setSaving(true)
    try {
      const saved = destination
        ? await updateDestination(
            destination.id,
            payload as Omit<DestinationPayload, 'status'>,
          )
        : await createDestination(payload)
      onSaved(saved)
    } catch (saveError: unknown) {
      const message = errorMessage(saveError)
      const errorCode =
        typeof saveError === 'object' && saveError && 'code' in saveError
          ? String((saveError as { code: unknown }).code)
          : ''
      if (errorCode === 'DESTINATION_DUPLICATE') {
        setError(message)
      } else if (errorCode === 'GEO_PLACE_DUPLICATE') {
        setError(message)
      } else if (errorCode === 'DESTINATION_NAME_INVALID') {
        setFieldErrors((current) => ({ ...current, name: message }))
      } else {
        setError(message)
      }
      document
        .getElementById('destination-form-alert')
        ?.scrollIntoView({ block: 'center' })
    } finally {
      setSaving(false)
    }
  }

  const selectedPlaceLabel = selectedPlace
    ? [selectedPlace.name, selectedPlace.admin1Name, selectedPlace.countryName]
        .filter(Boolean)
        .join(', ')
    : null

  return (
    <>
      <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!saving) onOpenChange(nextOpen)
      }}
    >
      <DialogContent className="max-h-[94dvh] overflow-y-auto sm:max-w-2xl lg:max-w-5xl">
        <DialogHeader>
          <DialogTitle>
            {editing ? 'Edit destination' : 'Create destination'}
          </DialogTitle>
          <DialogDescription>
            {editing
              ? 'Update the curated destination details.'
              : 'First find the geographical place, then add the curated destination details.'}
          </DialogDescription>
        </DialogHeader>

        {!editing ? (
          <div className="flex items-center gap-2 text-xs font-medium">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 ${
                step === 1
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground'
              }`}
            >
              <span className="grid size-4 place-items-center rounded-full bg-background/20">
                1
              </span>
              Find place
            </span>
            <span className="h-px flex-1 bg-border" />
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 ${
                step === 2
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground'
              }`}
            >
              <span className="grid size-4 place-items-center rounded-full bg-background/20">
                2
              </span>
              Details
            </span>
          </div>
        ) : null}

        {error ? (
          <Alert id="destination-form-alert" variant="destructive">
            <AlertTitle>Could not save destination</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        {step === 1 && !editing ? (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="destination-place-search">
                Search existing geographical places
              </Label>
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="destination-place-search"
                  className="pl-8"
                  placeholder="Search Pangong Tso, Manali, Spiti Valley, lakes, mountains..."
                  value={placeQuery}
                  onChange={(event) => {
                    setPlaceQuery(event.target.value)
                    setSelectedPlace(null)
                  }}
                  autoFocus
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Select an existing GeoNames place to link it, or create a new
                internal geographical place if it is missing.
              </p>
            </div>

            {placeSearchError ? (
              <Alert variant="destructive">
                <AlertTitle>Could not search places</AlertTitle>
                <AlertDescription>{placeSearchError}</AlertDescription>
              </Alert>
            ) : null}

            {selectedPlace ? (
              <div className="space-y-3 rounded-xl border bg-muted/30 p-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="flex items-center gap-1.5 font-medium">
                      <MapPin className="size-4 text-primary" />
                      {selectedPlace.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {[
                        selectedPlace.featureCodeName,
                        selectedPlace.admin2Name,
                        selectedPlace.admin1Name,
                        selectedPlace.countryName,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {selectedPlace.latitude.toFixed(4)},{' '}
                      {selectedPlace.longitude.toFixed(4)}
                    </p>
                  </div>
                  <Badge variant="secondary">{selectedPlace.featureCode}</Badge>
                </div>
                <DestinationMap
                  places={[
                    {
                      id: selectedPlace.id,
                      name: selectedPlace.name,
                      latitude: selectedPlace.latitude,
                      longitude: selectedPlace.longitude,
                      subtitle: selectedPlace.featureCodeName,
                    },
                  ]}
                  selectedId={selectedPlace.id}
                  center={coordsFromSummary(selectedPlace)}
                  zoom={9}
                  className="h-52 w-full"
                />
              </div>
            ) : null}

            {placeSearching ? (
              <p className="text-sm text-muted-foreground">
                Searching places...
              </p>
            ) : placeResults.length > 0 ? (
              <div className="max-h-72 space-y-1.5 overflow-y-auto rounded-xl border p-2">
                {placeResults.map((place) => {
                  const selected = selectedPlace?.id === place.id
                  const possibleDuplicate =
                    placeQuery.trim().length > 0 &&
                    place.name.toLowerCase() === placeQuery.trim().toLowerCase()
                  return (
                    <button
                      key={place.id}
                      type="button"
                      onClick={() => applySelectedPlace(place)}
                      className={`flex w-full items-start justify-between gap-3 rounded-lg border p-2.5 text-left transition-colors ${
                        selected
                          ? 'border-primary bg-primary/5'
                          : 'border-transparent hover:bg-muted'
                      }`}
                    >
                      <span className="min-w-0">
                        <span className="flex items-center gap-2 text-sm font-medium">
                          <span className="truncate">{place.name}</span>
                          {possibleDuplicate ? (
                            <Badge variant="destructive">
                              Possible duplicate
                            </Badge>
                          ) : null}
                        </span>
                        <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                          {[
                            place.featureCode,
                            place.featureCodeName,
                            place.admin2Name,
                            place.admin1Name,
                            place.countryName,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </span>
                        {place.matchedName &&
                        place.matchedName !== place.name ? (
                          <span className="mt-0.5 block text-xs text-muted-foreground">
                            Matched alternate name: {place.matchedName}
                          </span>
                        ) : null}
                      </span>
                      {selected ? (
                        <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                      ) : null}
                    </button>
                  )
                })}
              </div>
            ) : placeQuery.trim().length >= 2 && !placeSearching ? (
              <Alert>
                <AlertTitle>No matching geographical place found</AlertTitle>
                <AlertDescription>
                  You can create a new internal place and link the destination
                  to it.
                </AlertDescription>
              </Alert>
            ) : null}

            <DialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-between">
              <Button
                type="button"
                variant="outline"
                onClick={handleCreateNewPlace}
                disabled={saving}
              >
                <Plus />
                Place not listed — create new place
              </Button>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  disabled={saving}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  onClick={handleContinueWithPlace}
                  disabled={!selectedPlace}
                >
                  Use selected place
                  <Check />
                </Button>
              </div>
            </DialogFooter>
          </div>
        ) : (
          <form className="space-y-5" onSubmit={handleSubmit}>
            {selectedPlaceLabel ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-muted/30 px-3 py-2.5 text-sm">
                <span className="flex items-center gap-2">
                  <MapPin className="size-4 text-primary" />
                  <span>
                    Linked place:{' '}
                    <span className="font-medium">{selectedPlaceLabel}</span>
                  </span>
                </span>
                <Badge variant="secondary">GeoNames reference</Badge>
              </div>
            ) : (
              <Alert>
                <AlertTitle>New internal geographical place</AlertTitle>
                <AlertDescription>
                  No GeoNames place is linked. Saving will create an internal
                  geographical record without inventing a GeoNames ID.{' '}
                  {creatingInternalPlace ? '' : ''}
                </AlertDescription>
              </Alert>
            )}

            {duplicateChecking ? (
              <p className="text-xs text-muted-foreground">
                Checking for possible duplicates...
              </p>
            ) : duplicateCandidates.length > 0 ? (
              <Alert>
                <AlertTitle>Possible duplicate destinations</AlertTitle>
                <AlertDescription>
                  <ul className="mt-1 list-disc space-y-1 pl-4">
                    {duplicateCandidates.map((candidate) => (
                      <li key={candidate.id}>
                        {candidate.name} — {candidate.countryName}
                      </li>
                    ))}
                  </ul>
                </AlertDescription>
              </Alert>
            ) : null}

            <section className="space-y-4">
              <h3 className="text-sm font-semibold">Basic information</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="destination-name">Destination name *</Label>
                  <Input
                    id="destination-name"
                    value={name}
                    onChange={(event) => {
                      setName(event.target.value)
                      clearFieldError('name')
                    }}
                    aria-invalid={Boolean(fieldErrors.name) || undefined}
                  />
                  {fieldErrors.name ? (
                    <p role="alert" className="text-xs text-destructive">
                      {fieldErrors.name}
                    </p>
                  ) : null}
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="destination-short-description">
                    Short description
                  </Label>
                  <Textarea
                    id="destination-short-description"
                    rows={2}
                    maxLength={300}
                    value={shortDescription}
                    onChange={(event) =>
                      setShortDescription(event.target.value)
                    }
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="destination-full-description">
                    Full description
                  </Label>
                  <Textarea
                    id="destination-full-description"
                    rows={4}
                    maxLength={5000}
                    value={fullDescription}
                    onChange={(event) => setFullDescription(event.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Category *</Label>
                  <Select
                    value={categoryId}
                    onValueChange={(value) => {
                      setCategoryId(value)
                      setSubcategoryId('')
                      clearFieldError('categoryId')
                    }}
                  >
                    <SelectTrigger
                      className="w-full"
                      aria-invalid={
                        Boolean(fieldErrors.categoryId) || undefined
                      }
                    >
                      <SelectValue placeholder="Choose category" />
                    </SelectTrigger>
                    <SelectContent>
                      {topLevelCategories.map((category) => (
                        <SelectItem key={category.id} value={category.id}>
                          {category.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {fieldErrors.categoryId ? (
                    <p role="alert" className="text-xs text-destructive">
                      {fieldErrors.categoryId}
                    </p>
                  ) : null}
                </div>
                <div className="space-y-1.5">
                  <Label>Subcategory</Label>
                  <Select
                    value={subcategoryId || 'none'}
                    onValueChange={(value) =>
                      setSubcategoryId(value === 'none' ? '' : value)
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      {subcategories.map((category) => (
                        <SelectItem key={category.id} value={category.id}>
                          {category.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="destination-tags">Tags</Label>
                  <Input
                    id="destination-tags"
                    placeholder="mountain, weekend, trekking"
                    value={tagsText}
                    onChange={(event) => setTagsText(event.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">
                    Comma-separated tags.
                  </p>
                </div>
              </div>
            </section>

            <section className="space-y-4 border-t pt-4">
              <h3 className="text-sm font-semibold">Location</h3>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="space-y-1.5">
                  <Label>Country *</Label>
                  <Select value={countryCode} onValueChange={setCountryCode}>
                    <SelectTrigger
                      className="w-full"
                      aria-invalid={
                        Boolean(fieldErrors.countryCode) || undefined
                      }
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {countries.map((country) => (
                        <SelectItem key={country.code} value={country.code}>
                          {country.name} ({country.code})
                        </SelectItem>
                      ))}
                      {!countries.some(
                        (country) => country.code === countryCode,
                      ) ? (
                        <SelectItem value={countryCode}>
                          {countryCode}
                        </SelectItem>
                      ) : null}
                    </SelectContent>
                  </Select>
                  {!countriesLoaded ? (
                    <p className="text-xs text-muted-foreground">
                      Loading countries...
                    </p>
                  ) : null}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="destination-admin1">State / region</Label>
                  <Input
                    id="destination-admin1"
                    value={admin1Name}
                    onChange={(event) => setAdmin1Name(event.target.value)}
                    placeholder="e.g. Himachal Pradesh"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="destination-admin2">District</Label>
                  <Input
                    id="destination-admin2"
                    value={admin2Name}
                    onChange={(event) => setAdmin2Name(event.target.value)}
                    placeholder="e.g. Kullu"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="destination-city">City / village</Label>
                  <Input
                    id="destination-city"
                    value={cityName}
                    onChange={(event) => setCityName(event.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="destination-latitude">Latitude *</Label>
                  <Input
                    id="destination-latitude"
                    type="number"
                    step="any"
                    value={latitude}
                    onChange={(event) => {
                      setLatitude(event.target.value)
                      clearFieldError('latitude')
                    }}
                    aria-invalid={Boolean(fieldErrors.latitude) || undefined}
                  />
                  {fieldErrors.latitude ? (
                    <p role="alert" className="text-xs text-destructive">
                      {fieldErrors.latitude}
                    </p>
                  ) : null}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="destination-longitude">Longitude *</Label>
                  <Input
                    id="destination-longitude"
                    type="number"
                    step="any"
                    value={longitude}
                    onChange={(event) => {
                      setLongitude(event.target.value)
                      clearFieldError('longitude')
                    }}
                    aria-invalid={Boolean(fieldErrors.longitude) || undefined}
                  />
                  {fieldErrors.longitude ? (
                    <p role="alert" className="text-xs text-destructive">
                      {fieldErrors.longitude}
                    </p>
                  ) : null}
                </div>
                <div className="space-y-1.5 sm:col-span-2 lg:col-span-2">
                  <Label htmlFor="destination-address">
                    Address / locality
                  </Label>
                  <Input
                    id="destination-address"
                    value={address}
                    onChange={(event) => setAddress(event.target.value)}
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2 lg:col-span-4">
                  <div className="flex items-center justify-between gap-2">
                    <Label>Map location picker</Label>
                    <span className="text-xs text-muted-foreground">
                      Click the map to set latitude and longitude.
                    </span>
                  </div>
                  <DestinationMap
                    pickedPoint={mapPicked}
                    onPick={(coords) => {
                      setLatitude(String(coords.latitude))
                      setLongitude(String(coords.longitude))
                      clearFieldError('latitude')
                      clearFieldError('longitude')
                    }}
                    center={mapPicked}
                    zoom={mapPicked ? 9 : 5}
                    className="h-64 w-full"
                  />
                </div>
              </div>
            </section>

            <section className="space-y-4 border-t pt-4">
              <h3 className="text-sm font-semibold">Additional information</h3>
              <div className="space-y-2">
                <Label>Images</Label>
                <p className="text-xs text-muted-foreground">
                  Choose images from the media gallery or upload new images.
                </p>
                <div>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setMediaPickerOpen(true)}
                  >
                    <ImagePlus />
                    Choose images
                  </Button>
                </div>
                {fieldErrors.image ? (
                  <p role="alert" className="text-xs text-destructive">
                    {fieldErrors.image}
                  </p>
                ) : null}
                {images.length > 0 ? (
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                    {images.map((image, index) => (
                      <div
                        key={`${image.url}-${index}`}
                        className="relative aspect-[4/3] overflow-hidden rounded-lg border bg-muted"
                      >
                        <img
                          src={image.url}
                          alt={image.alt || 'Destination image'}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          aria-label="Remove image"
                          onClick={() =>
                            setImages((current) =>
                              current.filter(
                                (_, itemIndex) => itemIndex !== index,
                              ),
                            )
                          }
                          className="absolute top-1 right-1 grid size-6 place-items-center rounded-md bg-destructive/90 text-white hover:bg-destructive"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="destination-highlights">Highlights</Label>
                  <Textarea
                    id="destination-highlights"
                    rows={3}
                    placeholder="One highlight per line"
                    value={highlightsText}
                    onChange={(event) => setHighlightsText(event.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="destination-best-time">
                    Best time to visit
                  </Label>
                  <Input
                    id="destination-best-time"
                    value={bestTimeToVisit}
                    onChange={(event) => setBestTimeToVisit(event.target.value)}
                    placeholder="e.g. March to June"
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="destination-notes">Notes</Label>
                  <Textarea
                    id="destination-notes"
                    rows={3}
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                  />
                </div>
              </div>
            </section>

            <section className="space-y-4 border-t pt-4">
              <h3 className="text-sm font-semibold">Source & status</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Source</Label>
                  <Select
                    value={selectedPlace ? 'geonames' : sourceType}
                    onValueChange={(value) =>
                      setSourceType(
                        value as 'geonames' | 'internal' | 'external',
                      )
                    }
                    disabled={Boolean(selectedPlace)}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {selectedPlace ? (
                        <SelectItem value="geonames">
                          Existing geographical place
                        </SelectItem>
                      ) : (
                        <>
                          <SelectItem value="internal">
                            Internal creation
                          </SelectItem>
                          <SelectItem value="external">
                            External reference
                          </SelectItem>
                        </>
                      )}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="destination-external-ref">
                    External reference
                  </Label>
                  <Input
                    id="destination-external-ref"
                    value={externalReference}
                    onChange={(event) => {
                      setExternalReference(event.target.value)
                      clearFieldError('externalReference')
                    }}
                    placeholder="Optional external ID or URL"
                    aria-invalid={
                      Boolean(fieldErrors.externalReference) || undefined
                    }
                  />
                  {fieldErrors.externalReference ? (
                    <p role="alert" className="text-xs text-destructive">
                      {fieldErrors.externalReference}
                    </p>
                  ) : null}
                </div>
                {!editing ? (
                  <div className="space-y-1.5">
                    <Label>Status</Label>
                    <Select
                      value={status}
                      onValueChange={(value) =>
                        setStatus(value as 'draft' | 'pending_review')
                      }
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="draft">Draft</SelectItem>
                        <SelectItem value="pending_review">
                          Pending review
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <Label>Current status</Label>
                    <p className="rounded-lg border px-2.5 py-2 text-sm capitalize">
                      {destination?.status.replace('_', ' ')}
                    </p>
                  </div>
                )}
              </div>
              {!selectedPlace ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="destination-admin1-code">
                      State code (optional)
                    </Label>
                    <Input
                      id="destination-admin1-code"
                      value={admin1Code}
                      onChange={(event) => setAdmin1Code(event.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="destination-admin2-code">
                      District code (optional)
                    </Label>
                    <Input
                      id="destination-admin2-code"
                      value={admin2Code}
                      onChange={(event) => setAdmin2Code(event.target.value)}
                    />
                  </div>
                </div>
              ) : null}
            </section>

            <DialogFooter className="flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:justify-between">
              <div>
                {!editing && step === 2 ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleBack}
                    disabled={saving}
                  >
                    <ArrowLeft />
                    Back to search
                  </Button>
                ) : null}
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  disabled={saving}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving
                    ? 'Saving...'
                    : editing
                      ? 'Save changes'
                      : 'Create destination'}
                </Button>
              </div>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
      </Dialog>

      <MediaPickerDialog
        open={mediaPickerOpen}
        onOpenChange={setMediaPickerOpen}
        onSelect={addImages}
        multiple
        title="Choose destination images"
        description="Pick a folder and select images, or upload new images."
      />
    </>
  )
}
