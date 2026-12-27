import { LocateFixed, MapPin, Plus, RotateCcw, Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { errorMessage } from '@/api/client'
import {
  listCountryAdministrativeAreas,
  listCountries,
  listFeatureClasses,
  listFeatureCodes,
  nearbyGeo,
  searchGeo,
} from '@/api/geo'
import { listDestinationCategories } from '@/api/destinations'
import { useAuth } from '@/auth/auth-context'
import { CreateDestinationDialog } from '@/components/destination/create-destination-dialog'
import {
  DestinationMap,
  type MapPlace,
} from '@/components/destination/destination-map'
import { PlaceDetailPanel } from '@/components/destination/place-detail-panel'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import type {
  Country,
  DestinationCategory,
  GeoFeatureClass,
  GeoFeatureCode,
  GeoListMeta,
  GeoPlaceSearchItem,
  GeoPlaceSummary,
} from './destination-data'
import { formatNumber } from './destination-data'

type ExploreResult = GeoPlaceSearchItem & { distanceKm?: number }

interface ExploreFilters {
  q: string
  featureClass: string
  featureCode: string
  countryCode: string
  admin1Code: string
  admin2Code: string
  categoryId: string
}

const INITIAL_FILTERS: ExploreFilters = {
  q: '',
  featureClass: 'all',
  featureCode: 'all',
  countryCode: 'IN',
  admin1Code: 'all',
  admin2Code: 'all',
  categoryId: 'all',
}

const PAGE_LIMIT = 30

export function DestinationExplorePage() {
  const navigate = useNavigate()
  const { can } = useAuth()
  const [filters, setFilters] = useState<ExploreFilters>(INITIAL_FILTERS)
  const [page, setPage] = useState(1)
  const [results, setResults] = useState<ExploreResult[]>([])
  const [meta, setMeta] = useState<GeoListMeta | null>(null)
  const [selectedPlace, setSelectedPlace] = useState<GeoPlaceSummary | null>(
    null,
  )
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadToken, setReloadToken] = useState(0)
  const [nearbyActive, setNearbyActive] = useState(false)
  const [nearbyLoading, setNearbyLoading] = useState(false)

  const [featureClasses, setFeatureClasses] = useState<GeoFeatureClass[]>([])
  const [featureCodes, setFeatureCodes] = useState<GeoFeatureCode[]>([])
  const [countries, setCountries] = useState<Country[]>([])
  const [categories, setCategories] = useState<DestinationCategory[]>([])
  const [admin1Areas, setAdmin1Areas] = useState<GeoPlaceSummary[]>([])
  const [admin2Areas, setAdmin2Areas] = useState<GeoPlaceSummary[]>([])
  const [createOpen, setCreateOpen] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    let cancelled = false
    Promise.all([
      listFeatureClasses(controller.signal),
      listFeatureCodes(undefined, controller.signal),
      listCountries({ page: 1, limit: 500 }, controller.signal),
      listDestinationCategories(true, controller.signal),
    ])
      .then(([classes, codes, countryResult, categoryResult]) => {
        if (cancelled) return
        setFeatureClasses(classes.data)
        setFeatureCodes(codes.data)
        setCountries(countryResult.data)
        setCategories(categoryResult.data)
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
      controller.abort()
    }
  }, [])

  const selectedCountry = useMemo(
    () => countries.find((country) => country.code === filters.countryCode),
    [countries, filters.countryCode],
  )

  useEffect(() => {
    const controller = new AbortController()
    let cancelled = false
    if (!selectedCountry) {
      setAdmin1Areas([])
      return
    }
    listCountryAdministrativeAreas(
      selectedCountry.id,
      { level: 1, limit: 100 },
      controller.signal,
    )
      .then((result) => {
        if (!cancelled) setAdmin1Areas(result.data)
      })
      .catch(() => {
        if (!cancelled) setAdmin1Areas([])
      })
    return () => {
      cancelled = true
      controller.abort()
    }
  }, [selectedCountry])

  useEffect(() => {
    const controller = new AbortController()
    let cancelled = false
    if (!selectedCountry || filters.admin1Code === 'all') {
      setAdmin2Areas([])
      return
    }
    listCountryAdministrativeAreas(
      selectedCountry.id,
      { level: 2, parentAdmin1Code: filters.admin1Code, limit: 100 },
      controller.signal,
    )
      .then((result) => {
        if (!cancelled) setAdmin2Areas(result.data)
      })
      .catch(() => {
        if (!cancelled) setAdmin2Areas([])
      })
    return () => {
      cancelled = true
      controller.abort()
    }
  }, [filters.admin1Code, selectedCountry])

  useEffect(() => {
    const controller = new AbortController()
    let cancelled = false
    const timer = window.setTimeout(() => {
      setLoading(true)
      setError(null)
      setNearbyActive(false)
      searchGeo(
        {
          q: filters.q.trim() || undefined,
          page,
          limit: PAGE_LIMIT,
          featureClass:
            filters.featureClass !== 'all' ? filters.featureClass : undefined,
          featureCode:
            filters.featureCode !== 'all' ? filters.featureCode : undefined,
          countryCode:
            filters.countryCode !== 'all' ? filters.countryCode : undefined,
          admin1Code:
            filters.admin1Code !== 'all' ? filters.admin1Code : undefined,
          admin2Code:
            filters.admin2Code !== 'all' ? filters.admin2Code : undefined,
          categoryId:
            filters.categoryId !== 'all' ? filters.categoryId : undefined,
        },
        controller.signal,
      )
        .then((response) => {
          if (cancelled) return
          setResults(response.data)
          setMeta(response.meta)
        })
        .catch((searchError: unknown) => {
          if (cancelled) return
          if (
            searchError instanceof DOMException &&
            searchError.name === 'AbortError'
          )
            return
          setError(errorMessage(searchError))
        })
        .finally(() => {
          if (!cancelled) setLoading(false)
        })
    }, 250)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [filters, page, reloadToken])

  const filteredFeatureCodes = useMemo(
    () =>
      filters.featureClass === 'all'
        ? featureCodes
        : featureCodes.filter(
            (code) => code.classCode === filters.featureClass,
          ),
    [featureCodes, filters.featureClass],
  )

  const mapPlaces = useMemo<MapPlace[]>(() => {
    const map = new Map<string, MapPlace>()
    for (const item of results) {
      map.set(item.id, {
        id: item.id,
        name: item.name,
        latitude: item.latitude,
        longitude: item.longitude,
        subtitle: `${item.featureCodeName} · ${item.admin1Name || item.countryName}`,
      })
    }
    if (selectedPlace && !map.has(selectedPlace.id)) {
      map.set(selectedPlace.id, {
        id: selectedPlace.id,
        name: selectedPlace.name,
        latitude: selectedPlace.latitude,
        longitude: selectedPlace.longitude,
        subtitle: `${selectedPlace.featureCodeName} · ${selectedPlace.countryName}`,
      })
    }
    return Array.from(map.values())
  }, [results, selectedPlace])

  const updateFilter = <Key extends keyof ExploreFilters>(
    key: Key,
    value: ExploreFilters[Key],
  ) => {
    setFilters((current) => ({
      ...current,
      [key]: value,
      ...(key === 'featureClass' ? { featureCode: 'all' } : {}),
      ...(key === 'countryCode'
        ? { admin1Code: 'all', admin2Code: 'all' }
        : {}),
      ...(key === 'admin1Code' ? { admin2Code: 'all' } : {}),
    }))
    setPage(1)
  }

  const handleReset = () => {
    setFilters(INITIAL_FILTERS)
    setPage(1)
    setNearbyActive(false)
  }

  const handleSelect = (id: string) => {
    const match =
      results.find((item) => item.id === id) ??
      (selectedPlace?.id === id ? selectedPlace : undefined)
    if (match) {
      setSelectedPlace(match)
      window.setTimeout(() => {
        document
          .getElementById(`explore-result-${id}`)
          ?.scrollIntoView({ block: 'nearest' })
      }, 0)
    }
  }

  const handleNearby = async () => {
    if (!selectedPlace) return
    setNearbyLoading(true)
    setError(null)
    try {
      const response = await nearbyGeo({
        latitude: selectedPlace.latitude,
        longitude: selectedPlace.longitude,
        radiusKm: 50,
        limit: 30,
      })
      setResults(
        response.data.map((place) => ({
          ...place,
          score: 0,
          matchedName: null,
          distanceKm: place.distanceKm,
        })),
      )
      setMeta({
        page: 1,
        limit: 30,
        total: response.data.length,
        totalPages: 1,
      })
      setNearbyActive(true)
      setPage(1)
    } catch (nearbyError) {
      setError(errorMessage(nearbyError))
    } finally {
      setNearbyLoading(false)
    }
  }

  const activeFilterCount = Object.entries(filters).filter(([key, value]) => {
    if (key === 'q') return value.trim().length > 0
    if (key === 'countryCode') return value !== INITIAL_FILTERS.countryCode
    return value !== 'all'
  }).length

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
            Destination
          </p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Explore
          </h1>
          <p className="text-sm text-muted-foreground">
            Search the geographical master and explore places on the map.
          </p>
        </div>
        {can('destination.create') ? (
          <Button type="button" onClick={() => setCreateOpen(true)}>
            <Plus />
            Create Destination
          </Button>
        ) : null}
      </div>

      <Card>
        <CardContent className="space-y-4 p-4">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              aria-label="Search geographical places"
              placeholder="Search Pangong Tso, Ladakh, Manali, Spiti Valley, lakes, mountains, villages..."
              className="h-11 pl-9 text-base"
              value={filters.q}
              onChange={(event) => updateFilter('q', event.target.value)}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">
                Feature class
              </Label>
              <Select
                value={filters.featureClass}
                onValueChange={(value) => updateFilter('featureClass', value)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All classes</SelectItem>
                  {featureClasses.map((item) => (
                    <SelectItem key={item.code} value={item.code}>
                      {item.code} · {item.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">
                Feature code
              </Label>
              <Select
                value={filters.featureCode}
                onValueChange={(value) => updateFilter('featureCode', value)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  <SelectItem value="all">All codes</SelectItem>
                  {filteredFeatureCodes.map((code) => (
                    <SelectItem key={code.id} value={code.code}>
                      {code.code} · {code.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Country</Label>
              <Select
                value={filters.countryCode}
                onValueChange={(value) => updateFilter('countryCode', value)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All countries</SelectItem>
                  {countries.map((country) => (
                    <SelectItem key={country.code} value={country.code}>
                      {country.name} ({country.code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">
                State / region
              </Label>
              <Select
                value={filters.admin1Code}
                onValueChange={(value) => updateFilter('admin1Code', value)}
                disabled={!selectedCountry}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  <SelectItem value="all">All states</SelectItem>
                  {admin1Areas.map((area) => (
                    <SelectItem
                      key={area.id}
                      value={area.admin1Code || area.id}
                    >
                      {area.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">District</Label>
              <Select
                value={filters.admin2Code}
                onValueChange={(value) => updateFilter('admin2Code', value)}
                disabled={filters.admin1Code === 'all'}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  <SelectItem value="all">All districts</SelectItem>
                  {admin2Areas.map((area) => (
                    <SelectItem
                      key={area.id}
                      value={area.admin2Code || area.id}
                    >
                      {area.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">
                Destination category
              </Label>
              <Select
                value={filters.categoryId}
                onValueChange={(value) => updateFilter('categoryId', value)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All categories</SelectItem>
                  {categories.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      {category.parentName
                        ? `${category.parentName} / ${category.name}`
                        : category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <Badge variant="secondary">
                {meta ? formatNumber(meta.total) : 0}{' '}
                {meta?.total === 1 ? 'place' : 'places'}
              </Badge>
              {meta?.fuzzy ? (
                <Badge variant="outline">Fuzzy match fallback</Badge>
              ) : null}
              {nearbyActive ? (
                <Badge variant="outline">
                  Nearby within 50 km of {selectedPlace?.name}
                </Badge>
              ) : null}
            </div>
            <div className="flex items-center gap-2">
              {activeFilterCount > 0 ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleReset}
                >
                  <RotateCcw className="size-3.5" />
                  Clear filters ({activeFilterCount})
                </Button>
              ) : null}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void handleNearby()}
                disabled={!selectedPlace || nearbyLoading}
              >
                <LocateFixed />
                {nearbyLoading ? 'Finding...' : 'Nearby places'}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Could not load places</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center gap-3">
            {error}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setReloadToken((token) => token + 1)}
            >
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardContent className="p-3">
            <div className="mb-2 flex items-center justify-between gap-2 px-1">
              <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                Search results
              </p>
              {loading ? (
                <span className="text-xs text-muted-foreground">
                  Loading...
                </span>
              ) : null}
            </div>
            {loading && results.length === 0 ? (
              <div className="space-y-2">
                {Array.from({ length: 6 }, (_, index) => (
                  <Skeleton key={index} className="h-20 w-full rounded-lg" />
                ))}
              </div>
            ) : results.length === 0 ? (
              <div className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
                No places match these filters. Try a different name or clear the
                filters.
              </div>
            ) : (
              <div
                className={`max-h-[720px] space-y-1.5 overflow-y-auto pr-1 transition-opacity ${
                  loading ? 'opacity-60' : ''
                }`}
                aria-busy={loading}
              >
                {results.map((place) => {
                  const selected = selectedPlace?.id === place.id
                  return (
                    <button
                      key={place.id}
                      id={`explore-result-${place.id}`}
                      type="button"
                      onClick={() => handleSelect(place.id)}
                      className={`w-full rounded-xl border p-3 text-left transition-colors ${
                        selected
                          ? 'border-primary bg-primary/5 ring-1 ring-primary/30'
                          : 'border-transparent bg-muted/30 hover:border-border hover:bg-muted/60'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="flex items-center gap-1.5 text-sm font-medium">
                            <MapPin className="size-3.5 shrink-0 text-muted-foreground" />
                            <span className="truncate">{place.name}</span>
                          </p>
                          <p className="mt-0.5 truncate text-xs text-muted-foreground">
                            {[
                              place.featureCode,
                              place.featureCodeName,
                              place.admin2Name,
                              place.admin1Name,
                              place.countryName,
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {place.latitude.toFixed(4)},{' '}
                            {place.longitude.toFixed(4)}
                            {place.distanceKm !== undefined
                              ? ` · ${place.distanceKm} km away`
                              : ''}
                          </p>
                          {place.matchedName &&
                          place.matchedName !== place.name ? (
                            <p className="mt-0.5 truncate text-xs text-muted-foreground">
                              Alternate: {place.matchedName}
                            </p>
                          ) : null}
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <Badge variant="secondary">
                            {place.featureClass}
                          </Badge>
                          {place.population > 0 ? (
                            <span className="text-[11px] text-muted-foreground">
                              pop. {formatNumber(place.population)}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </button>
                  )
                })}
                {meta && meta.totalPages > 1 && !nearbyActive ? (
                  <div className="flex items-center justify-between gap-2 pt-2 text-xs">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={page <= 1}
                      onClick={() =>
                        setPage((current) => Math.max(1, current - 1))
                      }
                    >
                      Previous
                    </Button>
                    <span className="text-muted-foreground">
                      Page {meta.page} of {meta.totalPages}
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={page >= meta.totalPages}
                      onClick={() => setPage((current) => current + 1)}
                    >
                      Next
                    </Button>
                  </div>
                ) : null}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-4 lg:col-span-7">
          <Card>
            <CardContent className="p-2">
              <DestinationMap
                places={mapPlaces}
                selectedId={selectedPlace?.id ?? null}
                onSelect={handleSelect}
                className="h-[420px] w-full"
                emptyMessage={
                  results.length === 0 && !selectedPlace
                    ? 'Search for a geographical place to see it on the map.'
                    : undefined
                }
              />
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <PlaceDetailPanel
                placeId={selectedPlace?.id ?? null}
                onSelectPlace={(place) => setSelectedPlace(place)}
              />
            </CardContent>
          </Card>
        </div>
      </div>

      <CreateDestinationDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        categories={categories}
        onSaved={() => {
          setCreateOpen(false)
          navigate('/destination/my-destinations')
        }}
      />
    </div>
  )
}
