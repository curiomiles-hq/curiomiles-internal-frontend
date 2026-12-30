import { Check, FolderOpen, FolderPlus, Search, Upload } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { errorMessage } from '@/api/client'
import {
  createMediaFolder,
  listMediaAssets,
  listMediaFolders,
  type MediaAsset,
  type MediaAssetListMeta,
  type MediaFolder,
  type MediaType,
} from '@/api/media'
import { MediaUploadDialog } from '@/components/media/media-upload-dialog'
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
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

const PAGE_SIZE = 24

interface MediaPickerDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSelect: (assets: MediaAsset[]) => void
  multiple?: boolean
  title?: string
  description?: string
  mediaType?: MediaType
}

export function MediaPickerDialog({
  open,
  onOpenChange,
  onSelect,
  multiple = false,
  title = 'Media gallery',
  description,
  mediaType = 'image',
}: MediaPickerDialogProps) {
  const isVideoPicker = mediaType === 'video'
  const assetLabel = isVideoPicker ? 'video' : 'image'
  const assetLabelPlural = isVideoPicker ? 'videos' : 'images'
  const [folders, setFolders] = useState<MediaFolder[]>([])
  const [foldersLoading, setFoldersLoading] = useState(false)
  const [foldersError, setFoldersError] = useState<string | null>(null)
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null)
  const [assets, setAssets] = useState<MediaAsset[]>([])
  const [meta, setMeta] = useState<MediaAssetListMeta | null>(null)
  const [assetsLoading, setAssetsLoading] = useState(false)
  const [assetsError, setAssetsError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [creatingFolder, setCreatingFolder] = useState(false)
  const [newFolderName, setNewFolderName] = useState('')
  const [creatingFolderBusy, setCreatingFolderBusy] = useState(false)
  const [uploadOpen, setUploadOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const controller = new AbortController()
    setFolders([])
    setFoldersLoading(true)
    setFoldersError(null)
    setSelectedFolderId(null)
    setAssets([])
    setMeta(null)
    setAssetsError(null)
    setQuery('')
    setPage(1)
    setSelectedIds([])
    setCreatingFolder(false)
    setNewFolderName('')
    setUploadOpen(false)
    listMediaFolders(controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return
        setFolders(result.data)
        setSelectedFolderId(result.data[0]?.id ?? null)
      })
      .catch((loadError: unknown) => {
        if (controller.signal.aborted) return
        setFoldersError(errorMessage(loadError))
      })
      .finally(() => {
        if (!controller.signal.aborted) setFoldersLoading(false)
      })
    return () => controller.abort()
  }, [open])

  useEffect(() => {
    if (!open || !selectedFolderId) return
    const controller = new AbortController()
    let cancelled = false
    const timer = window.setTimeout(() => {
      setAssetsLoading(true)
      setAssetsError(null)
      listMediaAssets(
        {
          folderId: selectedFolderId,
          q: query.trim() || undefined,
          mediaType,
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
  }, [open, selectedFolderId, query, page, mediaType])

  const selectedAssets = useMemo(
    () => assets.filter((asset) => selectedIds.includes(asset.id)),
    [assets, selectedIds],
  )

  const selectFolder = (folderId: string) => {
    setSelectedFolderId(folderId)
    setQuery('')
    setPage(1)
    setSelectedIds([])
  }

  const toggleAsset = (asset: MediaAsset) => {
    setSelectedIds((current) => {
      if (multiple) {
        return current.includes(asset.id)
          ? current.filter((id) => id !== asset.id)
          : [...current, asset.id]
      }
      return [asset.id]
    })
  }

  const handleUploaded = (asset: MediaAsset) => {
    setAssets((current) => {
      if (current.some((item) => item.id === asset.id)) return current
      return [asset, ...current]
    })
    setSelectedIds((current) => {
      if (multiple) return Array.from(new Set([...current, asset.id]))
      return [asset.id]
    })
    setMeta((current) =>
      current
        ? {
            ...current,
            total: current.total + 1,
            totalPages: Math.max(1, Math.ceil((current.total + 1) / current.limit)),
          }
        : current,
    )
    void listMediaFolders()
      .then((result) => setFolders(result.data))
      .catch(() => undefined)
  }

  const handleCreateFolder = async () => {
    const name = newFolderName.trim()
    if (!name) {
      setFoldersError('Enter a folder name.')
      return
    }
    setCreatingFolderBusy(true)
    setFoldersError(null)
    try {
      const created = await createMediaFolder({ name })
      const result = await listMediaFolders()
      setFolders(result.data)
      setCreatingFolder(false)
      setNewFolderName('')
      selectFolder(created.id)
    } catch (createError) {
      setFoldersError(errorMessage(createError))
    } finally {
      setCreatingFolderBusy(false)
    }
  }

  const handleAddSelected = () => {
    if (selectedAssets.length === 0) return
    onSelect(selectedAssets)
    onOpenChange(false)
  }

  const selectedFolder = folders.find((folder) => folder.id === selectedFolderId) ?? null

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-5xl">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>
              {description ??
                `Choose a folder and select ${assetLabelPlural}, or upload new ones.`}
            </DialogDescription>
          </DialogHeader>

          {foldersError ? (
            <Alert variant="destructive">
              <AlertTitle>Media gallery error</AlertTitle>
              <AlertDescription>{foldersError}</AlertDescription>
            </Alert>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-[210px_minmax(0,1fr)]">
            <div className="flex max-h-44 flex-col gap-2 sm:max-h-[58dvh]">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  Folders
                </p>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => {
                    setCreatingFolder((current) => !current)
                    setNewFolderName('')
                  }}
                  aria-label="New folder"
                  title="New folder"
                >
                  <FolderPlus />
                </Button>
              </div>

              {creatingFolder ? (
                <form
                  className="space-y-1.5"
                  onSubmit={(event) => {
                    event.preventDefault()
                    void handleCreateFolder()
                  }}
                >
                  <Input
                    value={newFolderName}
                    onChange={(event) => setNewFolderName(event.target.value)}
                    placeholder="Folder name"
                    maxLength={80}
                    autoFocus
                  />
                  <div className="flex gap-1.5">
                    <Button type="submit" size="xs" disabled={creatingFolderBusy}>
                      {creatingFolderBusy ? 'Creating...' : 'Create'}
                    </Button>
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      onClick={() => {
                        setCreatingFolder(false)
                        setNewFolderName('')
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              ) : null}

              <div className="flex min-h-0 flex-1 gap-1.5 overflow-x-auto pb-1 sm:flex-col sm:overflow-x-hidden sm:overflow-y-auto sm:pr-1">
                {foldersLoading ? (
                  <>
                    <Skeleton className="h-9 w-36 shrink-0 sm:w-full" />
                    <Skeleton className="h-9 w-36 shrink-0 sm:w-full" />
                  </>
                ) : folders.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    No folders yet. Create one to start adding media.
                  </p>
                ) : (
                  folders.map((folder) => (
                    <button
                      key={folder.id}
                      type="button"
                      onClick={() => selectFolder(folder.id)}
                      className={cn(
                        'flex shrink-0 items-center gap-2 rounded-lg border px-2 py-1.5 text-left text-sm transition-colors sm:w-full',
                        folder.id === selectedFolderId
                          ? 'border-primary/40 bg-muted'
                          : 'hover:bg-muted/50',
                      )}
                    >
                      <FolderOpen className="size-3.5 shrink-0 text-muted-foreground" />
                      <span className="min-w-0 flex-1 truncate">{folder.name}</span>
                      <span className="text-xs text-muted-foreground">{folder.assetCount}</span>
                    </button>
                  ))
                )}
              </div>
            </div>

            <div className="flex min-h-[260px] flex-col gap-3 sm:max-h-[58dvh]">
              {selectedFolder ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{selectedFolder.name}</p>
                      {selectedFolder.description ? (
                        <p className="truncate text-xs text-muted-foreground">
                          {selectedFolder.description}
                        </p>
                      ) : null}
                    </div>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => setUploadOpen(true)}
                    >
                      <Upload />
                      Upload {assetLabelPlural}
                    </Button>
                  </div>

                  <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={query}
                      onChange={(event) => {
                        setQuery(event.target.value)
                        setPage(1)
                        setSelectedIds([])
                      }}
                      placeholder={`Search ${assetLabelPlural} in this folder`}
                      className="pl-8"
                    />
                  </div>

                  {assetsError ? (
                    <Alert variant="destructive">
                      <AlertTitle>Could not load {assetLabelPlural}</AlertTitle>
                      <AlertDescription>{assetsError}</AlertDescription>
                    </Alert>
                  ) : null}

                  <div className="min-h-0 flex-1 overflow-y-auto pr-1">
                    {assetsLoading ? (
                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
                        {Array.from({ length: 8 }, (_, index) => (
                          <Skeleton key={index} className="aspect-[4/3] w-full rounded-lg" />
                        ))}
                      </div>
                    ) : assets.length === 0 ? (
                      <div className="grid min-h-40 place-items-center rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                        {query.trim()
                          ? `No ${assetLabelPlural} match your search in this folder.`
                          : `No ${assetLabelPlural} in this folder yet. Upload ${assetLabelPlural} to get started.`}
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
                        {assets.map((asset) => {
                          const isSelected = selectedIds.includes(asset.id)
                          return (
                            <button
                              key={asset.id}
                              type="button"
                              onClick={() => toggleAsset(asset)}
                              aria-pressed={isSelected}
                              className={cn(
                                'group relative overflow-hidden rounded-lg border bg-muted text-left transition',
                                isSelected
                                  ? 'ring-2 ring-primary'
                                  : 'hover:ring-2 hover:ring-ring/40',
                              )}
                            >
                              {asset.mediaType === 'video' ? (
                                <video
                                  src={asset.url}
                                  muted
                                  playsInline
                                  preload="metadata"
                                  aria-label={asset.alt || asset.title || asset.fileName}
                                  className="aspect-[4/3] w-full bg-black object-cover"
                                />
                              ) : (
                                <img
                                  src={asset.url}
                                  alt={asset.alt || asset.title || asset.fileName}
                                  loading="lazy"
                                  className="aspect-[4/3] w-full object-cover"
                                />
                              )}
                              {asset.mediaType === 'video' ? (
                                <span className="absolute bottom-7 left-1.5 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-medium text-white">
                                  Video
                                </span>
                              ) : null}
                              {isSelected ? (
                                <span className="absolute top-1.5 right-1.5 grid size-5 place-items-center rounded-full bg-primary text-primary-foreground">
                                  <Check className="size-3" />
                                </span>
                              ) : null}
                              <span className="block truncate px-2 py-1.5 text-xs">
                                {asset.title || asset.fileName}
                              </span>
                            </button>
                          )
                        })}
                      </div>
                    )}
                  </div>

                  {meta && meta.totalPages > 1 ? (
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-2 text-xs text-muted-foreground">
                      <span>
                        Page {meta.page} of {meta.totalPages} · {meta.total}{' '}
                        {meta.total === 1 ? assetLabel : assetLabelPlural}
                      </span>
                      <div className="flex gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          disabled={meta.page <= 1}
                          onClick={() => {
                            setPage(meta.page - 1)
                            setSelectedIds([])
                          }}
                        >
                          Previous
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          disabled={meta.page >= meta.totalPages}
                          onClick={() => {
                            setPage(meta.page + 1)
                            setSelectedIds([])
                          }}
                        >
                          Next
                        </Button>
                      </div>
                    </div>
                  ) : null}
                </>
              ) : (
                <div className="grid min-h-40 flex-1 place-items-center rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                  {foldersLoading
                    ? 'Loading folders...'
                    : `Create a folder to start uploading and selecting ${assetLabelPlural}.`}
                </div>
              )}
            </div>
          </div>

          <DialogFooter>
            <p className="mr-auto text-xs text-muted-foreground">
              {selectedAssets.length} {selectedAssets.length === 1 ? assetLabel : assetLabelPlural}{' '}
              selected
            </p>
            <DialogClose asChild>
              <Button type="button" variant="outline">
                Cancel
              </Button>
            </DialogClose>
            <Button
              type="button"
              disabled={selectedAssets.length === 0}
              onClick={handleAddSelected}
            >
              Add selected
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {selectedFolderId ? (
        <MediaUploadDialog
          open={uploadOpen}
          onOpenChange={setUploadOpen}
          folderId={selectedFolderId}
          folderName={selectedFolder?.name ?? ''}
          allowVideo={isVideoPicker}
          allowImages={!isVideoPicker}
          onUploaded={handleUploaded}
        />
      ) : null}
    </>
  )
}
