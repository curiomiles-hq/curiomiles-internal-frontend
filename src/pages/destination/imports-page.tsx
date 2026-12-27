import {
  Eye,
  FileCheck2,
  Play,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react'
import { useEffect, useState } from 'react'

import { errorMessage } from '@/api/client'
import {
  getGeoImport,
  listGeoImports,
  retryGeoImport,
  startGeoImport,
  validateGeoImport,
} from '@/api/destination-imports'
import { ImportStatusBadge } from '@/components/destination/status-badges'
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
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  formatDate,
  formatNumber,
  type GeoImportValidationReport,
  type ImportJob,
  type ImportJobListMeta,
  type ImportJobStatus,
} from './destination-data'

const ACTIVE_STATUSES: ImportJobStatus[] = ['queued', 'running']

function progressPercent(job: ImportJob): number {
  if (job.totalRecords <= 0) return 0
  return Math.min(
    100,
    Math.round((job.processedRecords / job.totalRecords) * 100),
  )
}

export function DestinationImportsPage() {
  const [countryCode, setCountryCode] = useState('IN')
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [jobs, setJobs] = useState<ImportJob[]>([])
  const [meta, setMeta] = useState<ImportJobListMeta | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadToken, setReloadToken] = useState(0)
  const [validation, setValidation] =
    useState<GeoImportValidationReport | null>(null)
  const [validating, setValidating] = useState(false)
  const [starting, setStarting] = useState<'dry' | 'real' | null>(null)
  const [viewingJob, setViewingJob] = useState<ImportJob | null>(null)
  const [retryingId, setRetryingId] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    let cancelled = false
    setLoading(true)
    setError(null)
    listGeoImports(
      {
        page,
        limit: 20,
        status:
          statusFilter !== 'all'
            ? (statusFilter as ImportJobStatus)
            : undefined,
        countryCode: countryCode.trim() || undefined,
      },
      controller.signal,
    )
      .then((result) => {
        if (cancelled) return
        setJobs(result.data)
        setMeta(result.meta)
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
  }, [countryCode, page, reloadToken, statusFilter])

  useEffect(() => {
    if (!jobs.some((job) => ACTIVE_STATUSES.includes(job.status))) return
    const timer = window.setInterval(() => {
      setReloadToken((token) => token + 1)
    }, 1500)
    return () => window.clearInterval(timer)
  }, [jobs])

  useEffect(() => {
    if (!viewingJob || !ACTIVE_STATUSES.includes(viewingJob.status)) return
    const timer = window.setInterval(() => {
      getGeoImport(viewingJob.id)
        .then((updated) => setViewingJob(updated))
        .catch(() => undefined)
    }, 1500)
    return () => window.clearInterval(timer)
  }, [viewingJob])

  const handleValidate = async () => {
    setValidating(true)
    setError(null)
    try {
      setValidation(await validateGeoImport(countryCode))
    } catch (validateError) {
      setError(errorMessage(validateError))
    } finally {
      setValidating(false)
    }
  }

  const handleStart = async (dryRun: boolean) => {
    setStarting(dryRun ? 'dry' : 'real')
    setError(null)
    try {
      const job = await startGeoImport({ countryCode, dryRun })
      setPage(1)
      setViewingJob(job)
      setReloadToken((token) => token + 1)
    } catch (startError) {
      setError(errorMessage(startError))
    } finally {
      setStarting(null)
    }
  }

  const handleRetry = async (job: ImportJob) => {
    setRetryingId(job.id)
    setError(null)
    try {
      const retried = await retryGeoImport(job.id)
      setViewingJob(retried)
      setReloadToken((token) => token + 1)
    } catch (retryError) {
      setError(errorMessage(retryError))
    } finally {
      setRetryingId(null)
    }
  }

  const openJob = (job: ImportJob) => {
    setViewingJob(job)
    getGeoImport(job.id)
      .then((detail) => setViewingJob(detail))
      .catch(() => undefined)
  }

  const total = meta?.total ?? 0
  const totalPages = meta?.totalPages ?? 0

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
            Destination
          </p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Import Management
          </h1>
          <p className="text-sm text-muted-foreground">
            Validate, dry-run, import, and monitor GeoNames country datasets.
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

      <Card>
        <CardHeader>
          <CardTitle className="text-base">New GeoNames import</CardTitle>
          <CardDescription>
            Imports are streaming, idempotent, and preserve internal records.
            Dry runs do not write to the database.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-[12rem_1fr] sm:items-end">
            <div className="space-y-1">
              <Label htmlFor="import-country">Country code</Label>
              <Input
                id="import-country"
                value={countryCode}
                onChange={(event) =>
                  setCountryCode(event.target.value.toUpperCase())
                }
                placeholder="IN"
                maxLength={2}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => void handleValidate()}
                disabled={validating || starting !== null}
              >
                <FileCheck2 />
                {validating ? 'Validating...' : 'Validate files'}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => void handleStart(true)}
                disabled={starting !== null}
              >
                <ShieldAlert />
                {starting === 'dry' ? 'Starting...' : 'Dry run'}
              </Button>
              <Button
                type="button"
                onClick={() => void handleStart(false)}
                disabled={starting !== null}
              >
                <Play />
                {starting === 'real' ? 'Starting...' : 'Start import'}
              </Button>
            </div>
          </div>

          {validation ? (
            <div className="space-y-3 rounded-xl border p-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={validation.valid ? 'default' : 'destructive'}>
                  {validation.valid ? 'Validation passed' : 'Validation failed'}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  Country {validation.countryCode} · {validation.dataDir}
                </span>
              </div>
              {validation.issues.length > 0 ? (
                <Alert variant="destructive">
                  <AlertTitle>Issues</AlertTitle>
                  <AlertDescription>
                    <ul className="list-disc space-y-1 pl-4">
                      {validation.issues.map((issue) => (
                        <li key={issue}>{issue}</li>
                      ))}
                    </ul>
                  </AlertDescription>
                </Alert>
              ) : null}
              {validation.warnings.length > 0 ? (
                <Alert>
                  <AlertTitle>Warnings</AlertTitle>
                  <AlertDescription>
                    <ul className="list-disc space-y-1 pl-4">
                      {validation.warnings.map((warning) => (
                        <li key={warning}>{warning}</li>
                      ))}
                    </ul>
                  </AlertDescription>
                </Alert>
              ) : null}
              <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
                {validation.files.map((file) => (
                  <div
                    key={file.name}
                    className="flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-xs"
                  >
                    <span className="truncate font-medium">{file.name}</span>
                    <span className="flex shrink-0 items-center gap-1.5 text-muted-foreground">
                      {file.recordCount !== undefined
                        ? `${formatNumber(file.recordCount)} rows`
                        : null}
                      <Badge
                        variant={
                          file.exists
                            ? 'secondary'
                            : file.required
                              ? 'destructive'
                              : 'outline'
                        }
                      >
                        {file.exists
                          ? 'Found'
                          : file.required
                            ? 'Missing'
                            : 'Optional'}
                      </Badge>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Something went wrong</AlertTitle>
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

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-base">Import history</CardTitle>
            <CardDescription>{formatNumber(total)} jobs</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Select
              value={statusFilter}
              onValueChange={(value) => {
                setStatusFilter(value)
                setPage(1)
              }}
            >
              <SelectTrigger className="w-44" aria-label="Filter by status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="queued">Queued</SelectItem>
                <SelectItem value="running">Running</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="completed_with_errors">
                  Completed with errors
                </SelectItem>
                <SelectItem value="failed">Failed</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {loading && jobs.length === 0 ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 6 }, (_, index) => (
                <Skeleton key={index} className="h-11 w-full" />
              ))}
            </div>
          ) : jobs.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">
              No import jobs found for this filter.
            </div>
          ) : (
            <div
              className={loading ? 'opacity-60 transition-opacity' : ''}
              aria-busy={loading}
            >
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Import source</TableHead>
                    <TableHead>Country</TableHead>
                    <TableHead>File</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead className="text-right">Processed</TableHead>
                    <TableHead className="text-right">Inserted</TableHead>
                    <TableHead className="text-right">Updated</TableHead>
                    <TableHead className="text-right">Skipped</TableHead>
                    <TableHead className="text-right">Failed</TableHead>
                    <TableHead>Started</TableHead>
                    <TableHead>Completed</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {jobs.map((job) => (
                    <TableRow key={job.id}>
                      <TableCell className="capitalize">
                        {job.source}
                        {job.dryRun ? (
                          <Badge variant="outline" className="ml-1.5">
                            Dry run
                          </Badge>
                        ) : null}
                      </TableCell>
                      <TableCell>{job.countryCode}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {job.countryCode}.zip
                      </TableCell>
                      <TableCell>
                        <ImportStatusBadge status={job.status} />
                        {ACTIVE_STATUSES.includes(job.status) ? (
                          <div className="mt-1 h-1.5 w-24 overflow-hidden rounded-full bg-muted">
                            <div
                              className="h-full rounded-full bg-primary transition-all"
                              style={{ width: `${progressPercent(job)}%` }}
                            />
                          </div>
                        ) : null}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatNumber(job.totalRecords)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatNumber(job.processedRecords)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatNumber(job.insertedRecords)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatNumber(job.updatedRecords)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatNumber(job.skippedRecords)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatNumber(job.failedRecords)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                        {formatDate(job.startTime)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                        {formatDate(job.completionTime)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => openJob(job)}
                          >
                            <Eye /> View
                          </Button>
                          {job.status === 'failed' ||
                          job.status === 'completed_with_errors' ? (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              disabled={retryingId === job.id}
                              onClick={() => void handleRetry(job)}
                            >
                              <RotateCcw /> Retry
                            </Button>
                          ) : null}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {totalPages > 1 ? (
        <div className="flex items-center justify-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
          >
            Previous
          </Button>
          <span className="text-xs text-muted-foreground">
            Page {page} of {totalPages}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => setPage((current) => current + 1)}
          >
            Next
          </Button>
        </div>
      ) : null}

      <Sheet
        open={Boolean(viewingJob)}
        onOpenChange={(open) => {
          if (!open) setViewingJob(null)
        }}
      >
        <SheetContent
          side="right"
          className="w-full overflow-y-auto sm:max-w-xl"
        >
          <SheetHeader>
            <SheetTitle>Import job details</SheetTitle>
            <SheetDescription>
              {viewingJob
                ? `${viewingJob.source} · ${viewingJob.countryCode} · ${formatDate(viewingJob.createdAt)}`
                : ''}
            </SheetDescription>
          </SheetHeader>
          {viewingJob ? (
            <div className="space-y-5 overflow-y-auto p-4 pt-0">
              <div className="flex flex-wrap items-center gap-2">
                <ImportStatusBadge status={viewingJob.status} />
                {viewingJob.dryRun ? (
                  <Badge variant="outline">Dry run</Badge>
                ) : null}
                <Badge variant="secondary">Stage: {viewingJob.stage}</Badge>
                {viewingJob.retryOf ? (
                  <Badge variant="outline">
                    Retry of {viewingJob.retryOf.slice(-6)}
                  </Badge>
                ) : null}
              </div>

              {viewingJob.totalRecords > 0 ? (
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Primary place records</span>
                    <span>
                      {formatNumber(viewingJob.processedRecords)} /{' '}
                      {formatNumber(viewingJob.totalRecords)} (
                      {progressPercent(viewingJob)}%)
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary transition-all"
                      style={{ width: `${progressPercent(viewingJob)}%` }}
                    />
                  </div>
                  {viewingJob.stage === 'alternate_names' &&
                  viewingJob.stageProcessedRecords > 0 ? (
                    <p className="text-xs text-muted-foreground">
                      Alternate-names scan:{' '}
                      {formatNumber(viewingJob.stageProcessedRecords)} global
                      lines scanned.
                    </p>
                  ) : null}
                </div>
              ) : null}

              <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
                {[
                  ['Total', viewingJob.totalRecords],
                  ['Processed', viewingJob.processedRecords],
                  ['Inserted', viewingJob.insertedRecords],
                  ['Updated', viewingJob.updatedRecords],
                  ['Skipped', viewingJob.skippedRecords],
                  ['Failed', viewingJob.failedRecords],
                ].map(([label, value]) => (
                  <div
                    key={label as string}
                    className="rounded-lg border p-2.5"
                  >
                    <p className="text-xs text-muted-foreground">{label}</p>
                    <p className="text-lg font-semibold tabular-nums">
                      {formatNumber(value as number)}
                    </p>
                  </div>
                ))}
              </div>

              <dl className="space-y-2 text-sm">
                <div className="flex justify-between gap-3 border-b pb-1.5">
                  <dt className="text-muted-foreground">Job ID</dt>
                  <dd className="font-mono text-xs">{viewingJob.id}</dd>
                </div>
                <div className="flex justify-between gap-3 border-b pb-1.5">
                  <dt className="text-muted-foreground">Start time</dt>
                  <dd>{formatDate(viewingJob.startTime)}</dd>
                </div>
                <div className="flex justify-between gap-3 border-b pb-1.5">
                  <dt className="text-muted-foreground">Completion time</dt>
                  <dd>{formatDate(viewingJob.completionTime)}</dd>
                </div>
                <div className="flex justify-between gap-3 border-b pb-1.5">
                  <dt className="text-muted-foreground">Created by</dt>
                  <dd className="font-mono text-xs">
                    {viewingJob.createdBy ?? 'system'}
                  </dd>
                </div>
              </dl>

              {viewingJob.status === 'failed' ||
              viewingJob.status === 'completed_with_errors' ? (
                <Button
                  type="button"
                  variant="outline"
                  disabled={retryingId === viewingJob.id}
                  onClick={() => void handleRetry(viewingJob)}
                >
                  <RotateCcw />
                  {retryingId === viewingJob.id
                    ? 'Retrying...'
                    : 'Retry this import'}
                </Button>
              ) : null}

              <div className="space-y-2">
                <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  Error log ({viewingJob.errorLog.length})
                </p>
                {viewingJob.errorLog.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No errors were logged.
                  </p>
                ) : (
                  <div className="max-h-72 space-y-2 overflow-y-auto rounded-xl border p-2">
                    {viewingJob.errorLog.map((entry, index) => (
                      <div
                        key={index}
                        className="rounded-lg bg-muted/50 p-2 text-xs"
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant="outline">{entry.stage}</Badge>
                          {entry.file ? (
                            <span className="text-muted-foreground">
                              {entry.file}
                            </span>
                          ) : null}
                          {entry.line ? (
                            <span className="text-muted-foreground">
                              line {entry.line}
                            </span>
                          ) : null}
                          {entry.geonameId ? (
                            <span className="text-muted-foreground">
                              geonameId {entry.geonameId}
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-1 break-words">{entry.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </SheetContent>
      </Sheet>
    </div>
  )
}
