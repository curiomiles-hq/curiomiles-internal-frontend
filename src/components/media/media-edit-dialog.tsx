import { useEffect, useState, type FormEvent } from 'react'

import { ApiError, errorMessage } from '@/api/client'
import {
  listMediaTags,
  updateMediaAsset,
  type MediaAsset,
  type MediaSource,
  type MediaTagSummary,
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

interface MediaEditDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  asset: MediaAsset | null
  onSaved: (asset: MediaAsset) => void
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function MediaEditDialog({
  open,
  onOpenChange,
  asset,
  onSaved,
}: MediaEditDialogProps) {
  const [title, setTitle] = useState('')
  const [alt, setAlt] = useState('')
  const [destinationId, setDestinationId] = useState<string | null>(null)
  const [destinationName, setDestinationName] = useState('')
  const [tags, setTags] = useState<string[]>([])
  const [tagSuggestions, setTagSuggestions] = useState<MediaTagSummary[]>([])
  const [source, setSource] = useState<MediaSource>('internal')
  const [error, setError] = useState<string | null>(null)
  const [titleError, setTitleError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open || !asset) return
    const controller = new AbortController()
    setTitle(asset.title)
    setAlt(asset.alt)
    setDestinationId(asset.destinationId)
    setDestinationName(asset.destinationName ?? '')
    setTags(asset.tags)
    setSource(asset.source)
    setError(null)
    setTitleError(null)
    setSaving(false)
    listMediaTags(undefined, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return
        setTagSuggestions(result.data)
      })
      .catch(() => {
        if (!controller.signal.aborted) setTagSuggestions([])
      })
    return () => controller.abort()
  }, [open, asset])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!asset || saving) return
    setError(null)
    setTitleError(null)
    const trimmedTitle = title.trim()
    const trimmedAlt = alt.trim()
    if (trimmedTitle.length < 1 || trimmedTitle.length > 160) {
      setTitleError('Enter a title of 1 to 160 characters.')
      return
    }
    if (trimmedAlt.length > 160) {
      setError('Alt text must be 160 characters or fewer.')
      return
    }
    setSaving(true)
    try {
      const updated = await updateMediaAsset(asset.id, {
        title: trimmedTitle,
        alt: trimmedAlt,
        destinationId: destinationId || null,
        tags,
        source,
      })
      onSaved(updated)
    } catch (saveError) {
      if (saveError instanceof ApiError && saveError.code === 'MEDIA_ASSET_TITLE_INVALID') {
        setTitleError(saveError.message)
      } else {
        setError(errorMessage(saveError))
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!saving) onOpenChange(nextOpen)
      }}
    >
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Edit media details</DialogTitle>
          <DialogDescription>
            Update the title, alt text, destination, tags, and source shown in the media
            gallery.
          </DialogDescription>
        </DialogHeader>

        {asset ? (
          <form className="space-y-4" onSubmit={handleSubmit}>
            <div className="flex items-center gap-3 rounded-lg border p-3">
              <div className="aspect-[4/3] w-28 shrink-0 overflow-hidden rounded-md bg-muted">
                {asset.mediaType === 'video' ? (
                  <video
                    src={asset.url}
                    muted
                    playsInline
                    preload="metadata"
                    aria-label={asset.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <img
                    src={asset.url}
                    alt={asset.alt || asset.title || asset.fileName}
                    className="h-full w-full object-cover"
                  />
                )}
              </div>
              <div className="min-w-0 space-y-1">
                <p className="truncate text-sm font-medium" title={asset.fileName}>
                  {asset.fileName}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatFileSize(asset.sizeBytes)} · {asset.mimeType}
                </p>
                <Badge variant="outline" className="text-[10px]">
                  {asset.mediaType === 'video' ? 'Video' : 'Image'}
                </Badge>
              </div>
            </div>

            {error ? (
              <Alert variant="destructive">
                <AlertTitle>Could not update media</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="media-edit-title">Title</Label>
              <Input
                id="media-edit-title"
                value={title}
                disabled={saving}
                maxLength={160}
                onChange={(event) => {
                  setTitle(event.target.value)
                  setTitleError(null)
                }}
                aria-invalid={Boolean(titleError) || undefined}
              />
              {titleError ? (
                <p role="alert" className="text-xs text-destructive">
                  {titleError}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="media-edit-alt">Alt text (optional)</Label>
              <Input
                id="media-edit-alt"
                value={alt}
                disabled={saving}
                maxLength={160}
                onChange={(event) => setAlt(event.target.value)}
                placeholder="Describe the media for accessibility"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="media-edit-destination">Destination (optional)</Label>
                <DestinationSearchPicker
                  id="media-edit-destination"
                  value={destinationName}
                  destinationId={destinationId}
                  onChange={(selection) => {
                    setDestinationId(selection?.id ?? null)
                    setDestinationName(selection?.name ?? '')
                  }}
                  placeholder="Search destinations from destination service..."
                  disabled={saving}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="media-edit-source">Source</Label>
                <Select
                  value={source}
                  disabled={saving}
                  onValueChange={(value) => setSource(value as MediaSource)}
                >
                  <SelectTrigger id="media-edit-source" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="internal">Internal</SelectItem>
                    <SelectItem value="vendor">Vendor</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="media-edit-tags">Tags (optional)</Label>
              <MediaTagInput
                id="media-edit-tags"
                value={tags}
                suggestions={tagSuggestions}
                onChange={setTags}
                disabled={saving}
              />
              <p className="text-xs text-muted-foreground">
                Select an existing tag suggestion or type a new tag and press Enter. Duplicate
                tags are merged automatically.
              </p>
            </div>

            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline" disabled={saving}>
                  Cancel
                </Button>
              </DialogClose>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : 'Save changes'}
              </Button>
            </DialogFooter>
          </form>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
