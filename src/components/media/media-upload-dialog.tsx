import { FileVideo, Image as ImageIcon, Loader2, Upload, X } from 'lucide-react'
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'

import { errorMessage } from '@/api/client'
import {
  getMediaConfig,
  listMediaTags,
  type MediaAsset,
  type MediaConfig,
  type MediaSource,
  type MediaTagSummary,
  type MediaUploadMetadata,
} from '@/api/media'
import { MediaTagInput } from '@/components/media/media-tag-input'
import { DestinationSearchPicker } from '@/components/supply/destination-search-picker'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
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
import { prepareImageForUpload } from '@/lib/image-upload'
import { extractMediaInfo } from '@/lib/media-info'
import {
  inferMediaContentType,
  mediaTypeFromContentType,
  uploadMediaFile,
} from '@/lib/media-upload'

interface UploadEntry {
  id: string
  file: File
  title: string
  alt: string
  uploading?: boolean
  error?: string
}

interface MediaUploadDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  folderId: string
  folderName: string
  allowVideo: boolean
  allowImages?: boolean
  onUploaded: (asset: MediaAsset) => void
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function titleFromFileName(fileName: string): string {
  const withoutExtension = fileName.replace(/\.[^.]+$/, '').trim()
  return (withoutExtension || 'Untitled').slice(0, 160)
}

const IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp,image/gif'
const VIDEO_ACCEPT = 'video/mp4,video/webm,video/quicktime'

export function MediaUploadDialog({
  open,
  onOpenChange,
  folderId,
  folderName,
  allowVideo,
  allowImages = true,
  onUploaded,
}: MediaUploadDialogProps) {
  const [config, setConfig] = useState<MediaConfig | null>(null)
  const [configError, setConfigError] = useState<string | null>(null)
  const [entries, setEntries] = useState<UploadEntry[]>([])
  const [destinationId, setDestinationId] = useState<string | null>(null)
  const [destinationName, setDestinationName] = useState('')
  const [tags, setTags] = useState<string[]>([])
  const [tagSuggestions, setTagSuggestions] = useState<MediaTagSummary[]>([])
  const [source, setSource] = useState<MediaSource>('internal')
  const [error, setError] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (!open) return
    const controller = new AbortController()
    setConfig(null)
    setConfigError(null)
    setEntries([])
    setDestinationId(null)
    setDestinationName('')
    setTags([])
    setSource('internal')
    setError(null)
    setUploading(false)
    Promise.all([
      getMediaConfig(controller.signal),
      listMediaTags(undefined, controller.signal),
    ])
      .then(([loadedConfig, loadedTags]) => {
        if (controller.signal.aborted) return
        setConfig(loadedConfig)
        setTagSuggestions(loadedTags.data)
        setConfigError(null)
      })
      .catch((loadError: unknown) => {
        if (controller.signal.aborted) return
        setConfigError(errorMessage(loadError))
      })
    return () => controller.abort()
  }, [open])

  const updateEntry = (id: string, changes: Partial<UploadEntry>) => {
    setEntries((current) =>
      current.map((entry) => (entry.id === id ? { ...entry, ...changes } : entry)),
    )
  }

  const removeEntry = (id: string) => {
    setEntries((current) => current.filter((entry) => entry.id !== id))
  }

  const handleFilesSelected = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? [])
    event.target.value = ''
    if (files.length === 0) return
    const accepted: UploadEntry[] = []
    const rejected: string[] = []
    for (const file of files) {
      const contentType = inferMediaContentType(file)
      const mediaType = mediaTypeFromContentType(contentType)
      const isSupported = contentType.startsWith('image/') || contentType.startsWith('video/')
      if (!isSupported) {
        rejected.push(
          `${file.name}: choose ${allowImages && allowVideo ? 'an image or video' : allowVideo ? 'a video' : 'an image'} file.`,
        )
        continue
      }
      if (mediaType === 'video' && !allowVideo) {
        rejected.push(`${file.name}: video uploads are not available here.`)
        continue
      }
      if (mediaType === 'image' && !allowImages) {
        rejected.push(`${file.name}: image uploads are not available here.`)
        continue
      }
      accepted.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        file,
        title: titleFromFileName(file.name),
        alt: '',
      })
    }
    setEntries((current) => [...current, ...accepted])
    setError(rejected.length > 0 ? rejected.join(' ') : null)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (uploading) return
    setError(null)
    if (!config) {
      setError('Media upload configuration is not ready yet. Try again in a moment.')
      return
    }
    if (entries.length === 0) {
      setError(
        `Choose at least one ${allowImages && allowVideo ? 'image or video' : allowVideo ? 'video' : 'image'} to upload.`,
      )
      return
    }
    const invalidTitle = entries.find((entry) => {
      const title = entry.title.trim()
      return title.length < 1 || title.length > 160
    })
    if (invalidTitle) {
      setError('Each file needs a title of 1 to 160 characters.')
      return
    }

    setUploading(true)
    let hadFailure = false
    let uploadedAny = false
    const snapshot = [...entries]
    for (const entry of snapshot) {
      updateEntry(entry.id, { uploading: true, error: undefined })
      try {
        let file = entry.file
        if (inferMediaContentType(file).startsWith('image/')) {
          file = await prepareImageForUpload(file)
        }
        const contentType = inferMediaContentType(file)
        const mediaType = mediaTypeFromContentType(contentType)
        const maxMb =
          mediaType === 'video' ? config.maxVideoUploadMb : config.maxImageUploadMb
        if (file.size > maxMb * 1024 * 1024) {
          throw new Error(
            `${mediaType === 'video' ? 'Video' : 'Image'} must be ${maxMb} MB or smaller.`,
          )
        }
        const mediaInfo = await extractMediaInfo(file)
        const metadata: MediaUploadMetadata = {
          title: entry.title.trim(),
          alt: entry.alt.trim() || undefined,
          destinationId: destinationId ?? undefined,
          tags,
          source,
          width: mediaInfo.width ?? undefined,
          height: mediaInfo.height ?? undefined,
          durationSeconds:
            mediaType === 'video' ? (mediaInfo.durationSeconds ?? undefined) : undefined,
        }
        const asset = await uploadMediaFile(folderId, file, metadata, config)
        uploadedAny = true
        setEntries((current) => current.filter((item) => item.id !== entry.id))
        onUploaded(asset)
      } catch (uploadError) {
        hadFailure = true
        updateEntry(entry.id, { uploading: false, error: errorMessage(uploadError) })
      }
    }
    setUploading(false)
    if (uploadedAny) {
      try {
        const result = await listMediaTags()
        setTagSuggestions(result.data)
      } catch {
        // Tag suggestions refresh is best-effort after an upload.
      }
    }
    if (!hadFailure) {
      onOpenChange(false)
    }
  }

  const accept = [allowImages ? IMAGE_ACCEPT : null, allowVideo ? VIDEO_ACCEPT : null]
    .filter(Boolean)
    .join(',')

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!uploading) onOpenChange(nextOpen)
      }}
    >
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Upload media</DialogTitle>
          <DialogDescription>
            Add {allowImages && allowVideo ? 'images or videos' : allowVideo ? 'videos' : 'images'} to
            “{folderName}”. Fill in the details users will see in the media gallery.
          </DialogDescription>
        </DialogHeader>

        <form className="space-y-4" onSubmit={handleSubmit}>
          {configError ? (
            <Alert variant="destructive">
              <AlertTitle>Could not load upload settings</AlertTitle>
              <AlertDescription>{configError}</AlertDescription>
            </Alert>
          ) : null}

          <div className="space-y-2">
            <input
              ref={fileInputRef}
              type="file"
              accept={accept}
              multiple
              className="hidden"
              onChange={handleFilesSelected}
            />
            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="button"
                variant="secondary"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload />
                Choose files
              </Button>
              <p className="text-xs text-muted-foreground">
                {config
                  ? [
                      allowImages
                        ? `Images: JPEG, PNG, WebP, GIF up to ${config.maxImageUploadMb} MB.`
                        : null,
                      allowVideo
                        ? `Videos: MP4, WebM, MOV up to ${config.maxVideoUploadMb} MB.`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(' ')
                  : 'Loading upload limits...'}
              </p>
            </div>

            {entries.length === 0 ? (
              <div className="rounded-lg border border-dashed p-5 text-center text-sm text-muted-foreground">
                No files selected yet. Choose{' '}
                {allowImages && allowVideo ? 'images or videos' : allowVideo ? 'videos' : 'images'} to
                upload.
              </div>
            ) : (
              <div className="space-y-2.5">
                {entries.map((entry) => {
                  const contentType = inferMediaContentType(entry.file)
                  const isVideo = contentType.startsWith('video/')
                  return (
                    <div key={entry.id} className="rounded-lg border p-3">
                      <div className="mb-2 flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          {isVideo ? (
                            <FileVideo className="size-4 shrink-0 text-muted-foreground" />
                          ) : (
                            <ImageIcon className="size-4 shrink-0 text-muted-foreground" />
                          )}
                          <span className="min-w-0 flex-1 truncate text-sm font-medium">
                            {entry.file.name}
                          </span>
                          <Badge variant="outline" className="shrink-0">
                            {isVideo ? 'Video' : 'Image'}
                          </Badge>
                          <span className="shrink-0 text-xs text-muted-foreground">
                            {formatFileSize(entry.file.size)}
                          </span>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          disabled={uploading || entry.uploading}
                          onClick={() => removeEntry(entry.id)}
                          aria-label={`Remove ${entry.file.name}`}
                        >
                          <X />
                        </Button>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <Label htmlFor={`upload-title-${entry.id}`}>Title</Label>
                          <Input
                            id={`upload-title-${entry.id}`}
                            value={entry.title}
                            disabled={uploading}
                            maxLength={160}
                            onChange={(event) =>
                              updateEntry(entry.id, {
                                title: event.target.value,
                                error: undefined,
                              })
                            }
                            placeholder="Short media title"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor={`upload-alt-${entry.id}`}>Alt text (optional)</Label>
                          <Input
                            id={`upload-alt-${entry.id}`}
                            value={entry.alt}
                            disabled={uploading}
                            maxLength={160}
                            onChange={(event) =>
                              updateEntry(entry.id, {
                                alt: event.target.value,
                                error: undefined,
                              })
                            }
                            placeholder="Describe the media for accessibility"
                          />
                        </div>
                      </div>
                      {entry.error ? (
                        <p role="alert" className="mt-2 text-xs text-destructive">
                          {entry.error}
                        </p>
                      ) : null}
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="media-upload-destination">Destination (optional)</Label>
              <DestinationSearchPicker
                id="media-upload-destination"
                value={destinationName}
                destinationId={destinationId}
                onChange={(selection) => {
                  setDestinationId(selection?.id ?? null)
                  setDestinationName(selection?.name ?? '')
                }}
                placeholder="Search destinations from destination service..."
                disabled={uploading}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="media-upload-source">Source</Label>
              <Select
                value={source}
                disabled={uploading}
                onValueChange={(value) => setSource(value as MediaSource)}
              >
                <SelectTrigger id="media-upload-source" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="internal">Internal</SelectItem>
                  <SelectItem value="vendor">Vendor</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="media-upload-tags">Tags (optional)</Label>
              <MediaTagInput
                id="media-upload-tags"
                value={tags}
                suggestions={tagSuggestions}
                onChange={setTags}
                disabled={uploading}
              />
              <p className="text-xs text-muted-foreground">
                Select an existing tag suggestion or type a new tag and press Enter. Duplicate
                tags are merged automatically.
              </p>
            </div>
          </div>

          {error ? (
            <Alert variant="destructive">
              <AlertTitle>Could not upload media</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}

          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={uploading}>
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" disabled={uploading || entries.length === 0 || !config}>
              {uploading ? <Loader2 className="animate-spin" /> : <Upload />}
              {uploading
                ? 'Uploading...'
                : `Upload ${entries.length} ${entries.length === 1 ? 'file' : 'files'}`}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
