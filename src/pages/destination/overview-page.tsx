import {
  AlertTriangle,
  Bookmark,
  Building2,
  Globe2,
  Languages,
  Map,
  MapPin,
  Mountain,
  RefreshCw,
  TrendingUp,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { errorMessage } from '@/api/client'
import { getDestinationOverview } from '@/api/destinations'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  formatDate,
  formatNumber,
  type DestinationOverview,
} from './destination-data'
import { ImportStatusBadge } from '@/components/destination/status-badges'

interface StatCardProps {
  label: string
  value: number
  icon: typeof Map
  hint?: string
}

function StatCard({ label, value, icon: Icon, hint }: StatCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
        <div className="space-y-1">
          <CardDescription>{label}</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums">
            {formatNumber(value)}
          </CardTitle>
        </div>
        <span className="grid size-9 place-items-center rounded-lg bg-muted text-muted-foreground">
          <Icon className="size-4" />
        </span>
      </CardHeader>
      {hint ? (
        <CardContent>
          <p className="text-xs text-muted-foreground">{hint}</p>
        </CardContent>
      ) : null}
    </Card>
  )
}

export function DestinationOverviewPage() {
  const [overview, setOverview] = useState<DestinationOverview | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadToken, setReloadToken] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    let cancelled = false
    setLoading(true)
    setError(null)
    getDestinationOverview(controller.signal)
      .then((result) => {
        if (!cancelled) setOverview(result)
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
  }, [reloadToken])

  const stats = overview?.stats

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
            Destination
          </p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Overview
          </h1>
          <p className="text-sm text-muted-foreground">
            Live geographical master and curated destination statistics.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setReloadToken((token) => token + 1)}
          disabled={loading}
        >
          <RefreshCw className={loading ? 'animate-spin' : ''} />
          Refresh
        </Button>
      </div>

      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Could not load destination overview</AlertTitle>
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

      {loading && !stats ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 9 }, (_, index) => (
            <Skeleton key={index} className="h-28 w-full rounded-xl" />
          ))}
        </div>
      ) : stats ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <StatCard
              label="Total geographical places"
              value={stats.totalPlaces}
              icon={MapPin}
              hint={`${formatNumber(stats.totalInternalPlaces)} internal places`}
            />
            <StatCard
              label="Total countries"
              value={stats.totalCountries}
              icon={Globe2}
            />
            <StatCard
              label="States / administrative areas"
              value={stats.totalStates}
              icon={Building2}
            />
            <StatCard
              label="Cities and villages"
              value={stats.totalCitiesAndVillages}
              icon={Map}
            />
            <StatCard
              label="Natural features"
              value={stats.totalNaturalFeatures}
              icon={Mountain}
            />
            <StatCard
              label="Curated destinations"
              value={stats.totalCuratedDestinations}
              icon={Bookmark}
            />
            <StatCard
              label="Pending destination reviews"
              value={stats.pendingDestinationReviews}
              icon={TrendingUp}
            />
            <StatCard
              label="Total imported records"
              value={stats.totalImportedRecords}
              icon={MapPin}
              hint={`${formatNumber(stats.totalAlternateNames)} alternate names`}
            />
            <StatCard
              label="Failed import jobs"
              value={stats.failedImportJobs}
              icon={AlertTriangle}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Recent activity</CardTitle>
                <CardDescription>
                  Audit trail across destination workflows.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {overview.recentActivity.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No activity recorded yet.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {overview.recentActivity.map((activity) => (
                      <li
                        key={activity.id}
                        className="flex items-start justify-between gap-3 border-b pb-2 last:border-b-0 last:pb-0"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <p className="text-sm font-medium break-words">
                            {activity.summary}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {activity.action} · {formatDate(activity.createdAt)}
                          </p>
                        </div>
                        <Badge variant="outline" className="shrink-0">
                          {activity.entityType}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0">
                <div className="space-y-1">
                  <CardTitle className="text-base">Recent imports</CardTitle>
                  <CardDescription>
                    Latest GeoNames import jobs.
                  </CardDescription>
                </div>
                <Button asChild variant="outline" size="sm">
                  <Link to="/destination/imports">Manage imports</Link>
                </Button>
              </CardHeader>
              <CardContent>
                {overview.recentImports.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No import jobs yet.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {overview.recentImports.map((job) => (
                      <li
                        key={job.id}
                        className="flex flex-wrap items-center justify-between gap-2 border-b pb-2 last:border-b-0 last:pb-0"
                      >
                        <div className="space-y-0.5">
                          <p className="text-sm font-medium">
                            {job.source} · {job.countryCode}{' '}
                            {job.dryRun ? '(dry run)' : ''}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {formatNumber(job.processedRecords)} /{' '}
                            {formatNumber(job.totalRecords)} processed ·{' '}
                            {formatDate(job.completionTime ?? job.createdAt)}
                          </p>
                        </div>
                        <ImportStatusBadge status={job.status as never} />
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Quick links</CardTitle>
              <CardDescription>
                Jump into the destination module.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              <Button asChild variant="outline" size="sm">
                <Link to="/destination/explore">
                  <MapPin /> Explore places
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link to="/destination/places">
                  <Map /> All Places
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link to="/destination/my-destinations">
                  <Bookmark /> My Destinations
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link to="/destination/categories">
                  <Languages /> Categories
                </Link>
              </Button>
            </CardContent>
          </Card>
        </>
      ) : null}
    </div>
  )
}
