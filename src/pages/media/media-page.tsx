import {
  Check,
  Copy,
  ExternalLink,
  FolderOpen,
  Images,
  Info,
  MoreHorizontal,
  Pencil,
  Play,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react'
import { useEffect, useState } from 'react'

import { errorMessage } from '@/api/client'
import {
  deleteMediaAsset,
  deleteMediaFolder,
  listMediaAssets,
  listMediaFolders,
  type MediaAsset,
  type MediaAssetListMeta,
  type MediaFolder,
  type MediaType,
} from '@/api/media'
import { MediaDetailsDialog, type MediaDimensionsInfo } from '@/components/media/media-details-dialog'
import { MediaEditDialog } from '@/components/media/media-edit-dialog'
import { MediaFolderDialog } from '@/components/media/media-folder-dialog'
import { MediaUploadDialog } from '@/components/media/media-upload-dialog'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import {
  formatAspectRatio,
  formatBytes,
  formatDimensions,
  formatDuration,
} from '@/lib/media-info'
import { cn } from '@/lib/utils'

const PAGE_SIZE = 24
type MediaTypeFilter = 'all' | MediaType

const TYPE_FILTERS: Array<{ value: MediaTypeFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'image', label: 'Images' },
  { value: 'video', label: 'Videos' },
]

export function MediaPage() {
  const [folders, setFolders] = useState<MediaFolder[]>([])
  const [foldersLoading, setFoldersLoading] = useState(true)
  const [foldersError, setFoldersError] = useState<string | null>(null)
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null)
  const [assets, setAssets] = useState<MediaAsset[]>([])
  const [meta, setMeta] = useState<MediaAssetListMeta | null>(null)
  const [assetsLoading, setAssetsLoading] = useState(false)
  const [assetsError, setAssetsError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [mediaTypeFilter, setMediaTypeFilter] = useState<MediaTypeFilter>('all')
  const [page, setPage] = useState(1)
  const [revision, setRevision] = useState(0)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [uploadOpen, setUploadOpen] = useState(false)
  const [folderDialogOpen, setFolderDialogOpen] = useState(false)
  const [editingFolder, setEditingFolder] = useState<MediaFolder | null>(null)
  const [folderToDelete, setFolderToDelete] = useState<MediaFolder | null>(null)
  const [assetToDelete, setAssetToDelete] = useState<MediaAsset | null>(null)
  const [editingAsset, setEditingAsset] = useState<MediaAsset | null>(null)
  const [detailsAsset, setDetailsAsset] = useState<MediaAsset | null>(null)
  const [measuredInfo, setMeasuredInfo] = useState<Record<string, MediaDimensionsInfo>>({})
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const applyFolders = (nextFolders: MediaFolder[], preferredId?: string | null) => {
    setFolders(nextFolders)
    setSelectedFolderId((current) => {
      const target = preferredId ?? current
      if (target && nextFolders.some((folder) => folder.id === target)) return target
      return nextFolders[0]?.id ?? null
    })
  }

  const refreshFolders = async (preferredId?: string | null) => {
    const result = await listMediaFolders()
    applyFolders(result.data, preferredId)
  }

  useEffect(() => {
    const controller = new AbortController()
    setFoldersLoading(true)
    setFoldersError(null)
    listMediaFolders(controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return
        applyFolders(result.data)
      })
      .catch((loadError: unknown) => {
        if (controller.signal.aborted) return
        setFoldersError(errorMessage(loadError))
      })
      .finally(() => {
        if (!controller.signal.aborted) setFoldersLoading(false)
      })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (!selectedFolderId) {
      setAssets([])
      setMeta(null)
      return
    }
    const controller = new AbortController()
    let cancelled = false
    const timer = window.setTimeout(() => {
      setAssetsLoading(true)
      setAssetsError(null)
      listMediaAssets(
        {
          folderId: selectedFolderId,
          q: query.trim() || undefined,
          mediaType: mediaTypeFilter === 'all' ? undefined : mediaTypeFilter,
          page,
          limit: PAGE_SIZE,
        },
        controller.signal,
      )
        .then((result) => {
          if (cancelled) return
          setAssets(result.data)
          setMeta(result.meta)
        })
        .catch((loadError: unknown) => {
          if (cancelled) return
          if (loadError instanceof DOMException && loadError.name === 'AbortError') return
          setAssetsError(errorMessage(loadError))
        })
        .finally(() => {
          if (!cancelled) setAssetsLoading(false)
        })
    }, 150)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [selectedFolderId, query, mediaTypeFilter, page, revision])

  const selectedFolder = folders.find((folder) => folder.id === selectedFolderId) ?? null

  const selectFolder = (folderId: string) => {
    setSelectedFolderId(folderId)
    setQuery('')
    setPage(1)
    setAssetsError(null)
  }

  const handleUploaded = () => {
    setRevision((current) => current + 1)
    setFolders((current) =>
      current.map((folder) =>
        folder.id === selectedFolderId
          ? { ...folder, assetCount: folder.assetCount + 1 }
          : folder,
      ),
    )
  }

  const handleAssetUpdated = (updated: MediaAsset) => {
    setEditingAsset(null)
    setAssets((current) =>
      current.map((asset) => (asset.id === updated.id ? updated : asset)),
    )
    setDetailsAsset((current) => (current?.id === updated.id ? updated : current))
  }

  const getMediaInfo = (asset: MediaAsset): MediaDimensionsInfo => {
    const measured = measuredInfo[asset.id]
    return {
      width: asset.width ?? measured?.width ?? null,
      height: asset.height ?? measured?.height ?? null,
      durationSeconds: asset.durationSeconds ?? measured?.durationSeconds ?? null,
    }
  }

  const recordMeasured = (
    asset: MediaAsset,
    width: number,
    height: number,
    durationSeconds: number | null,
  ) => {
    if (asset.width && asset.height) return
    setMeasuredInfo((current) => {
      if (current[asset.id]) return current
      return {
        ...current,
        [asset.id]: {
          width: width > 0 ? width : null,
          height: height > 0 ? height : null,
          durationSeconds:
            durationSeconds !== null && Number.isFinite(durationSeconds)
              ? durationSeconds
              : null,
        },
      }
    })
  }

  const copyLink = async (asset: MediaAsset) => {
    try {
      await navigator.clipboard.writeText(asset.url)
      setCopiedId(asset.id)
      window.setTimeout(() => {
        setCopiedId((current) => (current === asset.id ? null : current))
      }, 2000)
    } catch {
      setAssetsError('Could not copy the image link to the clipboard.')
    }
  }

  const confirmDeleteFolder = async () => {
    if (!folderToDelete) return
    setDeleting(true)
    setDeleteError(null)
    try {
      await deleteMediaFolder(folderToDelete.id)
      setFolderToDelete(null)
      setQuery('')
      setPage(1)
      await refreshFolders(null)
    } catch (folderError) {
      setDeleteError(errorMessage(folderError))
    } finally {
      setDeleting(false)
    }
  }

  const confirmDeleteAsset = async () => {
    if (!assetToDelete) return
    setDeleting(true)
    setDeleteError(null)
    try {
      await deleteMediaAsset(assetToDelete.id)
      setAssetToDelete(null)
      setRevision((current) => current + 1)
      setFolders((current) =>
        current.map((folder) =>
          folder.id === selectedFolderId && folder.assetCount > 0
            ? { ...folder, assetCount: folder.assetCount - 1 }
            : folder,
        ),
      )
    } catch (assetError) {
      setDeleteError(errorMessage(assetError))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Media</h1>
          <p className="text-sm text-muted-foreground">
            Organize images and videos into folders, upload new media to S3, and copy their links
            for stays, activities, transports, and destinations.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => {
            setEditingFolder(null)
            setFolderDialogOpen(true)
          }}
        >
          <Plus />
          New folder
        </Button>
      </div>

      {foldersError ? (
        <Alert variant="destructive">
          <AlertTitle>Media gallery error</AlertTitle>
          <AlertDescription>{foldersError}</AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[270px_minmax(0,1fr)]">
        <Card className="h-fit py-0">
          <div className="flex items-center justify-between border-b px-4 py-3">
            <p className="text-sm font-semibold">Folders</p>
            <Badge variant="secondary">{folders.length}</Badge>
          </div>
          <CardContent className="space-y-1.5 p-3">
            {foldersLoading ? (
              <>
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </>
            ) : folders.length === 0 ? (
              <p className="px-1 py-4 text-center text-xs text-muted-foreground">
                No folders yet. Create your first folder to start adding media.
              </p>
            ) : (
              folders.map((folder) => {
                const isActive = folder.id === selectedFolderId
                return (
                  <div
                    key={folder.id}
                    className={cn(
                      'flex items-center gap-1 rounded-lg border px-2 py-1.5 transition-colors',
                      isActive ? 'border-primary/40 bg-muted' : 'hover:bg-muted/50',
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => selectFolder(folder.id)}
                      className="flex min-w-0 flex-1 items-center gap-2 text-left"
                    >
                      <FolderOpen className="size-4 shrink-0 text-muted-foreground" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{folder.name}</span>
                        {folder.description ? (
                          <span className="block truncate text-xs text-muted-foreground">
                            {folder.description}
                          </span>
                        ) : null}
                      </span>
                      <Badge variant="secondary">{folder.assetCount}</Badge>
                    </button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          aria-label={`Folder actions for ${folder.name}`}
                        >
                          <MoreHorizontal />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onSelect={() => {
                            setEditingFolder(folder)
                            setFolderDialogOpen(true)
                          }}
                        >
                          <Pencil />
                          Rename
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onSelect={() => {
                            setDeleteError(null)
                            setFolderToDelete(folder)
                          }}
                        >
                          <Trash2 />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                )
              })
            )}
          </CardContent>
        </Card>

        <div className="min-w-0 space-y-4">
          {!selectedFolderId ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center gap-3 py-14 text-center">
                <div className="grid size-12 place-items-center rounded-full bg-muted text-muted-foreground">
                  <Images className="size-5" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium">No folder selected</p>
                  <p className="max-w-sm text-xs text-muted-foreground">
                    {foldersLoading
                      ? 'Loading folders...'
                      : 'Create a folder to upload images and videos and get an S3 link for each file.'}
                  </p>
                </div>
                {!foldersLoading ? (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      setEditingFolder(null)
                      setFolderDialogOpen(true)
                    }}
                  >
                    <Plus />
                    New folder
                  </Button>
                ) : null}
              </CardContent>
            </Card>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="truncate text-lg font-semibold">
                    {selectedFolder?.name ?? 'Folder'}
                  </h2>
                  {selectedFolder?.description ? (
                    <p className="text-sm text-muted-foreground">{selectedFolder.description}</p>
                  ) : null}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div
                    className="flex rounded-lg border p-0.5"
                    role="group"
                    aria-label="Filter media by type"
                  >
                    {TYPE_FILTERS.map((filter) => (
                      <Button
                        key={filter.value}
                        type="button"
                        size="sm"
                        variant={mediaTypeFilter === filter.value ? 'secondary' : 'ghost'}
                        className="h-7"
                        aria-pressed={mediaTypeFilter === filter.value}
                        onClick={() => {
                          setMediaTypeFilter(filter.value)
                          setPage(1)
                        }}
                      >
                        {filter.label}
                      </Button>
                    ))}
                  </div>
                  <div className="relative w-full sm:w-52">
                    <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={query}
                      onChange={(event) => {
                        setQuery(event.target.value)
                        setPage(1)
                      }}
                      placeholder="Search media"
                      className="pl-8"
                    />
                  </div>
                  <Button type="button" onClick={() => setUploadOpen(true)}>
                    <Upload />
                    Upload media
                  </Button>
                </div>
              </div>

              {assetsError ? (
                <Alert variant="destructive">
                  <AlertTitle>Could not load media</AlertTitle>
                  <AlertDescription>{assetsError}</AlertDescription>
                </Alert>
              ) : null}

              {assetsLoading ? (
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                  {Array.from({ length: 8 }, (_, index) => (
                    <Skeleton key={index} className="aspect-[4/3] w-full rounded-xl" />
                  ))}
                </div>
              ) : assets.length === 0 ? (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center gap-3 py-14 text-center">
                    <div className="grid size-12 place-items-center rounded-full bg-muted text-muted-foreground">
                      <Images className="size-5" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-medium">
                        {query.trim()
                          ? 'No matching media'
                          : mediaTypeFilter === 'image'
                            ? 'No images in this folder yet'
                            : mediaTypeFilter === 'video'
                              ? 'No videos in this folder yet'
                              : 'No media in this folder yet'}
                      </p>
                      <p className="max-w-sm text-xs text-muted-foreground">
                        {query.trim()
                          ? 'Try a different search term or clear the search.'
                          : 'Upload images (JPEG, PNG, WebP, GIF) or videos (MP4, WebM, MOV). Each upload returns an S3 link.'}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid auto-rows-fr gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                  {assets.map((asset) => {
                    const mediaInfo = getMediaInfo(asset)
                    const hasDimensions = Boolean(mediaInfo.width && mediaInfo.height)
                    const ratio = formatAspectRatio(mediaInfo.width, mediaInfo.height)
                    const dimensionsSummary = hasDimensions
                      ? `${formatDimensions(mediaInfo.width, mediaInfo.height)} · ${ratio}${
                          asset.mediaType === 'video' && mediaInfo.durationSeconds
                            ? ` · ${formatDuration(mediaInfo.durationSeconds)}`
                            : ''
                        }`
                      : asset.mediaType === 'video' && mediaInfo.durationSeconds
                        ? `Duration ${formatDuration(mediaInfo.durationSeconds)}`
                        : 'Dimensions not recorded'
                    return (
                      <Card
                        key={asset.id}
                        className="flex h-full flex-col gap-0 overflow-hidden py-0"
                      >
                        <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-muted">
                          <a
                            href={asset.url}
                            target="_blank"
                            rel="noreferrer"
                            title={`Open ${asset.title} in a new tab`}
                            aria-label={`Open ${asset.title} in a new tab`}
                            className="group/preview absolute inset-0 block"
                          >
                            {asset.mediaType === 'video' ? (
                              <>
                                <video
                                  src={asset.url}
                                  muted
                                  playsInline
                                  preload="metadata"
                                  aria-label={asset.title}
                                  className="pointer-events-none h-full w-full object-cover"
                                  onLoadedMetadata={(event) => {
                                    const element = event.currentTarget
                                    recordMeasured(
                                      asset,
                                      element.videoWidth,
                                      element.videoHeight,
                                      Number.isFinite(element.duration)
                                        ? element.duration
                                        : null,
                                    )
                                  }}
                                />
                                <span className="pointer-events-none absolute inset-0 grid place-items-center">
                                  <span className="grid size-10 place-items-center rounded-full bg-black/55 text-white">
                                    <Play className="size-4 fill-current" />
                                  </span>
                                </span>
                              </>
                            ) : (
                              <img
                                src={asset.url}
                                alt={asset.alt || asset.title || asset.fileName}
                                loading="lazy"
                                className="h-full w-full object-cover"
                                onLoad={(event) => {
                                  const element = event.currentTarget
                                  recordMeasured(
                                    asset,
                                    element.naturalWidth,
                                    element.naturalHeight,
                                    null,
                                  )
                                }}
                              />
                            )}
                            <span className="pointer-events-none absolute inset-0 grid place-items-center bg-black/0 opacity-0 transition group-hover/preview:bg-black/20 group-hover/preview:opacity-100">
                              <span className="inline-flex items-center gap-1 rounded-full bg-black/70 px-2.5 py-1 text-xs font-medium text-white">
                                <ExternalLink className="size-3" />
                                Open
                              </span>
                            </span>
                          </a>
                          {hasDimensions ? (
                            <span className="pointer-events-none absolute bottom-1.5 left-1.5 z-10 rounded-md bg-black/65 px-1.5 py-0.5 text-[10px] font-medium text-white">
                              {ratio}
                            </span>
                          ) : null}
                          <div className="absolute top-1.5 right-1.5 z-10 flex gap-1">
                            <Button
                              type="button"
                              variant="secondary"
                              size="icon-xs"
                              onClick={() => setDetailsAsset(asset)}
                              aria-label={`View details for ${asset.title}`}
                              title="View details"
                            >
                              <Info />
                            </Button>
                            <Button
                              type="button"
                              variant="secondary"
                              size="icon-xs"
                              onClick={() => void copyLink(asset)}
                              aria-label={`Copy S3 link for ${asset.title}`}
                              title={copiedId === asset.id ? 'Link copied' : 'Copy S3 link'}
                            >
                              {copiedId === asset.id ? <Check /> : <Copy />}
                            </Button>
                            <Button
                              type="button"
                              variant="secondary"
                              size="icon-xs"
                              onClick={() => setEditingAsset(asset)}
                              aria-label={`Edit ${asset.title}`}
                              title="Edit details"
                            >
                              <Pencil />
                            </Button>
                            <Button
                              type="button"
                              variant="destructive"
                              size="icon-xs"
                              onClick={() => {
                                setDeleteError(null)
                                setAssetToDelete(asset)
                              }}
                              aria-label={`Delete ${asset.title}`}
                            >
                              <Trash2 />
                            </Button>
                          </div>
                        </div>
                        <div className="flex flex-1 flex-col gap-1.5 px-3 py-2.5">
                          <div className="flex h-5 items-center justify-between gap-2">
                            <p
                              className="min-w-0 flex-1 truncate text-sm font-medium"
                              title={asset.title}
                            >
                              {asset.title}
                            </p>
                            <Badge variant="outline" className="shrink-0 text-[10px]">
                              {asset.mediaType === 'video' ? 'Video' : 'Image'}
                            </Badge>
                          </div>
                          <p
                            className="h-4 truncate text-xs text-muted-foreground"
                            title={asset.fileName}
                          >
                            {asset.fileName} · {formatBytes(asset.sizeBytes)}
                          </p>
                          <p
                            className="h-4 truncate text-xs text-muted-foreground"
                            title={dimensionsSummary}
                          >
                            {dimensionsSummary}
                          </p>
                          <p
                            className="h-4 truncate text-xs text-muted-foreground"
                            title={asset.alt || undefined}
                          >
                            Description: {asset.alt || '—'}
                          </p>
                          <p
                            className="h-4 truncate text-xs text-muted-foreground"
                            title={asset.destinationName ?? undefined}
                          >
                            {asset.destinationName
                              ? `Destination: ${asset.destinationName}`
                              : '\u00a0'}
                          </p>
                          <div
                            className="flex h-5 items-center gap-1 overflow-hidden"
                            title={asset.tags.length > 0 ? asset.tags.join(', ') : undefined}
                          >
                            <Badge variant="secondary" className="shrink-0 text-[10px]">
                              {asset.source === 'vendor' ? 'Vendor' : 'Internal'}
                            </Badge>
                            {asset.tags.slice(0, 3).map((tag) => (
                              <Badge
                                key={tag}
                                variant="outline"
                                className="shrink-0 text-[10px]"
                              >
                                {tag}
                              </Badge>
                            ))}
                            {asset.tags.length > 3 ? (
                              <span className="shrink-0 text-[10px] text-muted-foreground">
                                +{asset.tags.length - 3}
                              </span>
                            ) : null}
                          </div>
                          <a
                            href={asset.url}
                            target="_blank"
                            rel="noreferrer"
                            title={`Open ${asset.url} in a new tab`}
                            className="flex h-5 items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground"
                          >
                            <span className="min-w-0 flex-1 truncate underline-offset-2 hover:underline">
                              {asset.url}
                            </span>
                            <ExternalLink className="size-3 shrink-0" />
                          </a>
                        </div>
                      </Card>
                    )
                  })}
                </div>
              )}

              {meta && meta.totalPages > 1 ? (
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span>
                    Page {meta.page} of {meta.totalPages} · {meta.total}{' '}
                    {meta.total === 1 ? 'file' : 'files'}
                  </span>
                  <div className="flex gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      disabled={meta.page <= 1}
                      onClick={() => setPage(meta.page - 1)}
                    >
                      Previous
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      disabled={meta.page >= meta.totalPages}
                      onClick={() => setPage(meta.page + 1)}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              ) : null}
            </>
          )}
        </div>
      </div>

      <MediaFolderDialog
        open={folderDialogOpen}
        onOpenChange={(nextOpen) => {
          setFolderDialogOpen(nextOpen)
          if (!nextOpen) setEditingFolder(null)
        }}
        folder={editingFolder}
        onSaved={(saved) => {
          setFolderDialogOpen(false)
          setEditingFolder(null)
          void refreshFolders(saved.id).catch((refreshError: unknown) =>
            setFoldersError(errorMessage(refreshError)),
          )
        }}
      />

      {selectedFolderId ? (
        <MediaUploadDialog
          open={uploadOpen}
          onOpenChange={setUploadOpen}
          folderId={selectedFolderId}
          folderName={selectedFolder?.name ?? ''}
          allowVideo
          onUploaded={handleUploaded}
        />
      ) : null}

      <MediaEditDialog
        open={Boolean(editingAsset)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setEditingAsset(null)
        }}
        asset={editingAsset}
        onSaved={handleAssetUpdated}
      />

      <MediaDetailsDialog
        open={Boolean(detailsAsset)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setDetailsAsset(null)
        }}
        asset={detailsAsset}
        folderName={selectedFolder?.name}
        mediaInfo={
          detailsAsset
            ? getMediaInfo(detailsAsset)
            : { width: null, height: null, durationSeconds: null }
        }
        onEdit={(asset) => {
          setEditingAsset(asset)
        }}
      />

      <Dialog
        open={Boolean(folderToDelete)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !deleting) {
            setFolderToDelete(null)
            setDeleteError(null)
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete folder?</DialogTitle>
            <DialogDescription>
              Deleting “{folderToDelete?.name}” also removes its {folderToDelete?.assetCount ?? 0}{' '}
              {folderToDelete?.assetCount === 1 ? 'file' : 'files'} from storage. This cannot be
              undone.
            </DialogDescription>
          </DialogHeader>
          {deleteError ? (
            <Alert variant="destructive">
              <AlertTitle>Could not delete folder</AlertTitle>
              <AlertDescription>{deleteError}</AlertDescription>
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
              onClick={() => void confirmDeleteFolder()}
            >
              {deleting ? 'Deleting...' : 'Delete folder'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(assetToDelete)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !deleting) {
            setAssetToDelete(null)
            setDeleteError(null)
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete media?</DialogTitle>
            <DialogDescription>
              “{assetToDelete?.title ?? assetToDelete?.fileName}” will be removed from storage and
              the media gallery. Any stay, activity, transport, or destination already using its
              link will stop showing it.
            </DialogDescription>
          </DialogHeader>
          {deleteError ? (
            <Alert variant="destructive">
              <AlertTitle>Could not delete media</AlertTitle>
              <AlertDescription>{deleteError}</AlertDescription>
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
              onClick={() => void confirmDeleteAsset()}
            >
              {deleting ? 'Deleting...' : 'Delete media'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
