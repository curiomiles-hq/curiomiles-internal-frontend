import {
  CheckCircle2,
  Clock3,
  Database,
  Globe2,
  Layers3,
  MapPin,
  Mountain,
  Ruler,
  Users,
} from 'lucide-react'
import { useEffect, useState } from 'react'

import { errorMessage } from '@/api/client'
import { getGeoPlace } from '@/api/geo'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  formatNumber,
  hasValue,
  type GeoPlaceDetail,
  type GeoPlaceSummary,
} from '@/pages/destination/destination-data'
import { DestinationMap } from './destination-map'

interface PlaceDetailPanelProps {
  placeId: string | null
  onSelectPlace?: (place: GeoPlaceSummary) => void
  compact?: boolean
}

function DetailRow({
  label,
  value,
}: {
  label: string
  value: string | number | null | undefined
}) {
  if (!hasValue(value)) return null
  return (
    <div className="grid grid-cols-[8.5rem_1fr] gap-2 border-b py-2 text-sm last:border-b-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words">
        {typeof value === 'number' ? formatNumber(value) : value}
      </dd>
    </div>
  )
}

export function PlaceDetailPanel({
  placeId,
  onSelectPlace,
  compact = false,
}: PlaceDetailPanelProps) {
  const [detail, setDetail] = useState<GeoPlaceDetail | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!placeId) {
      setDetail(null)
      setError(null)
      return
    }
    const controller = new AbortController()
    let cancelled = false
    setLoading(true)
    setError(null)
    getGeoPlace(placeId, controller.signal)
      .then((result) => {
        if (!cancelled) setDetail(result)
      })
      .catch((loadError: unknown) => {
        if (cancelled) return
        if (
          loadError instanceof DOMException &&
          loadError.name === 'AbortError'
        )
          return
        setError(errorMessage(loadError))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
      controller.abort()
    }
  }, [placeId])

  if (loading && !detail) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-7 w-2/3" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
      </div>
    )
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Could not load place details</AlertTitle>
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    )
  }

  if (!detail) {
    return (
      <div className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
        Select a place to see its geographical details.
      </div>
    )
  }

  const adminLine = [detail.admin2Name, detail.admin1Name, detail.countryName]
    .filter((value) => hasValue(value))
    .join(', ')

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-xl font-semibold tracking-tight break-words">
              {detail.name}
            </h2>
            {adminLine ? (
              <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                <MapPin className="size-3.5 shrink-0" />
                <span>{adminLine}</span>
              </p>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-1.5">
            <Badge variant="secondary">{detail.featureClass}</Badge>
            <Badge variant="outline">
              {detail.featureCode} · {detail.featureCodeName}
            </Badge>
          </div>
        </div>
        {detail.featureDescription ? (
          <p className="text-sm text-muted-foreground">
            {detail.featureDescription}
          </p>
        ) : null}
      </div>

      {detail.ancestors.length > 0 ? (
        <div className="space-y-1.5">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Administrative context
          </p>
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {detail.ancestors.map((ancestor, index) => (
              <span
                key={`${ancestor.type}-${ancestor.id}`}
                className="flex items-center gap-1.5"
              >
                {index > 0 ? (
                  <span className="text-muted-foreground">/</span>
                ) : null}
                <Badge variant="outline" className="font-normal">
                  {ancestor.type === 'country' ? (
                    <Globe2 className="size-3" />
                  ) : (
                    <Layers3 className="size-3" />
                  )}
                  {ancestor.name}
                </Badge>
              </span>
            ))}
          </div>
        </div>
      ) : null}

      <DestinationMap
        places={[
          {
            id: detail.id,
            name: detail.name,
            latitude: detail.latitude,
            longitude: detail.longitude,
            subtitle: `${detail.featureCodeName} · ${detail.countryName}`,
          },
        ]}
        selectedId={detail.id}
        center={{ latitude: detail.latitude, longitude: detail.longitude }}
        zoom={9}
        className={compact ? 'h-48 w-full' : 'h-56 w-full'}
      />

      <div className={compact ? 'grid gap-4' : 'grid gap-4 sm:grid-cols-2'}>
        <div className="rounded-xl border p-3">
          <p className="mb-1 flex items-center gap-1.5 text-xs font-medium tracking-wide text-muted-foreground uppercase">
            <Mountain className="size-3.5" /> Geography
          </p>
          <dl>
            <DetailRow label="Latitude" value={detail.latitude} />
            <DetailRow label="Longitude" value={detail.longitude} />
            <DetailRow
              label="Elevation"
              value={
                detail.elevation !== null
                  ? `${formatNumber(detail.elevation)} m`
                  : null
              }
            />
            <DetailRow
              label="Population"
              value={detail.population > 0 ? detail.population : null}
            />
            <DetailRow label="Time zone" value={detail.timezone} />
            {detail.admin3Code ? (
              <DetailRow label="Admin 3 code" value={detail.admin3Code} />
            ) : null}
            {detail.admin4Code ? (
              <DetailRow label="Admin 4 code" value={detail.admin4Code} />
            ) : null}
          </dl>
        </div>
        <div className="rounded-xl border p-3">
          <p className="mb-1 flex items-center gap-1.5 text-xs font-medium tracking-wide text-muted-foreground uppercase">
            <Database className="size-3.5" /> Provenance
          </p>
          <dl>
            <DetailRow
              label="Data source"
              value={detail.dataSource === 'internal' ? 'Internal' : 'GeoNames'}
            />
            <DetailRow label="GeoNames ID" value={detail.geonameId} />
            <DetailRow label="Source file" value={detail.sourceFile} />
            <DetailRow
              label="Source modified"
              value={detail.modificationDate}
            />
            <DetailRow label="Verification" value={detail.verificationStatus} />
          </dl>
          <div className="mt-2 flex flex-wrap gap-1.5 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Ruler className="size-3" /> {detail.featureClassName}
            </span>
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="size-3" /> Open data reference
            </span>
          </div>
        </div>
      </div>

      {detail.names.length > 0 ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              Alternate names
            </p>
            <Badge variant="secondary">{detail.totalAlternateNames}</Badge>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {detail.names.map((name) => (
              <Badge
                key={name.id}
                variant="outline"
                className="max-w-full font-normal"
              >
                <span className="truncate">{name.name}</span>
                {name.languageCode ? (
                  <span className="text-muted-foreground">
                    ({name.languageCode})
                  </span>
                ) : null}
                {name.isPreferred ? (
                  <span className="text-primary">★</span>
                ) : null}
              </Badge>
            ))}
          </div>
        </div>
      ) : null}

      {detail.relations.length > 0 ? (
        <div className="space-y-2">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Related geographical places
          </p>
          <div className="flex flex-wrap gap-2">
            {detail.relations.slice(0, 12).map((relation) => {
              const content = (
                <>
                  <span className="text-[10px] tracking-wide text-muted-foreground uppercase">
                    {relation.direction}
                  </span>
                  <span>{relation.place.name}</span>
                </>
              )
              return onSelectPlace ? (
                <button
                  key={relation.id}
                  type="button"
                  onClick={() => onSelectPlace(relation.place)}
                  className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition-colors hover:bg-muted"
                >
                  {content}
                </button>
              ) : (
                <span
                  key={relation.id}
                  className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs"
                >
                  {content}
                </span>
              )
            })}
          </div>
        </div>
      ) : null}

      {detail.population > 0 ? (
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Users className="size-3.5" /> Population{' '}
          {formatNumber(detail.population)}
          {detail.timezone ? (
            <>
              <Clock3 className="ml-2 size-3.5" /> {detail.timezone}
            </>
          ) : null}
        </p>
      ) : detail.timezone ? (
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Clock3 className="size-3.5" /> {detail.timezone}
        </p>
      ) : null}
    </div>
  )
}
