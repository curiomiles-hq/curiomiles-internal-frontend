import { Check, Copy, ExternalLink, Pencil } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'

import type { MediaAsset } from '@/api/media'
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
import {
  formatAspectRatio,
  formatAspectRatioOrientation,
  formatBytes,
  formatDimensions,
  formatDuration,
} from '@/lib/media-info'

export interface MediaDimensionsInfo {
  width: number | null
  height: number | null
  durationSeconds: number | null
}

interface MediaDetailsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  asset: MediaAsset | null
  folderName?: string
  mediaInfo: MediaDimensionsInfo
  onEdit?: (asset: MediaAsset) => void
}

function formatDateTime(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}

function DetailItem({
  label,
  children,
  fullWidth = false,
}: {
  label: string
  children: ReactNode
  fullWidth?: boolean
}) {
  return (
    <div className={fullWidth ? 'space-y-1 sm:col-span-2' : 'space-y-1'}>
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words text-sm">{children}</dd>
    </div>
  )
}

export function MediaDetailsDialog({
  open,
  onOpenChange,
  asset,
  folderName,
  mediaInfo,
  onEdit,
}: MediaDetailsDialogProps) {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (open) setCopied(false)
  }, [open, asset])

  const copyLink = async () => {
    if (!asset) return
    try {
      await navigator.clipboard.writeText(asset.url)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard may be unavailable; the link itself remains clickable.
    }
  }

  const ratio = formatAspectRatio(mediaInfo.width, mediaInfo.height)
  const orientation = formatAspectRatioOrientation(mediaInfo.width, mediaInfo.height)
  const hasDimensions = Boolean(mediaInfo.width && mediaInfo.height)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{asset?.title ?? 'Media details'}</DialogTitle>
          <DialogDescription>
            Preview and complete information for this media item.
          </DialogDescription>
        </DialogHeader>

        {asset ? (
          <>
            <div className="overflow-hidden rounded-lg border bg-muted">
              {asset.mediaType === 'video' ? (
                <video
                  src={asset.url}
                  controls
                  playsInline
                  preload="metadata"
                  className="max-h-72 w-full bg-black object-contain"
                />
              ) : (
                <img
                  src={asset.url}
                  alt={asset.alt || asset.title || asset.fileName}
                  className="max-h-72 w-full object-contain"
                />
              )}
            </div>

            <dl className="grid gap-x-6 gap-y-4 rounded-lg border p-4 sm:grid-cols-2">
              <DetailItem label="Type">
                <span className="inline-flex items-center gap-1.5">
                  <Badge variant="outline">{asset.mediaType === 'video' ? 'Video' : 'Image'}</Badge>
                  <span className="text-muted-foreground">{asset.mimeType}</span>
                </span>
              </DetailItem>
              <DetailItem label="Source">
                <Badge variant="secondary">
                  {asset.source === 'vendor' ? 'Vendor' : 'Internal'}
                </Badge>
              </DetailItem>
              <DetailItem label="Description / Alt text" fullWidth>
                {asset.alt ? asset.alt : <span className="text-muted-foreground">—</span>}
              </DetailItem>
              <DetailItem label="File name">{asset.fileName}</DetailItem>
              <DetailItem label="File size">
                {formatBytes(asset.sizeBytes)} ({asset.sizeBytes.toLocaleString()} bytes)
              </DetailItem>
              <DetailItem label="Dimensions">
                {hasDimensions ? (
                  formatDimensions(mediaInfo.width, mediaInfo.height)
                ) : (
                  <span className="text-muted-foreground">Not recorded</span>
                )}
              </DetailItem>
              <DetailItem label="Aspect ratio">
                {hasDimensions ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Badge variant="secondary">{ratio}</Badge>
                    {orientation ? (
                      <span className="text-muted-foreground">{orientation}</span>
                    ) : null}
                  </span>
                ) : (
                  <span className="text-muted-foreground">—</span>
                )}
              </DetailItem>
              {asset.mediaType === 'video' ? (
                <DetailItem label="Duration">
                  {formatDuration(mediaInfo.durationSeconds)}
                </DetailItem>
              ) : null}
              <DetailItem label="Destination">
                {asset.destinationName ?? (
                  <span className="text-muted-foreground">—</span>
                )}
              </DetailItem>
              <DetailItem label="Folder">{folderName ?? asset.folderId}</DetailItem>
              <DetailItem label="Tags" fullWidth>
                {asset.tags.length > 0 ? (
                  <span className="flex flex-wrap gap-1.5">
                    {asset.tags.map((tag) => (
                      <Badge key={tag} variant="outline">
                        {tag}
                      </Badge>
                    ))}
                  </span>
                ) : (
                  <span className="text-muted-foreground">—</span>
                )}
              </DetailItem>
              <DetailItem label="Created">{formatDateTime(asset.createdAt)}</DetailItem>
              <DetailItem label="Updated">{formatDateTime(asset.updatedAt)}</DetailItem>
              <DetailItem label="Media ID">{asset.id}</DetailItem>
              <DetailItem label="Created by">{asset.createdBy || '—'}</DetailItem>
              <DetailItem label="S3 / storage key" fullWidth>
                <code className="block rounded-md bg-muted px-2 py-1.5 text-xs break-all">
                  {asset.key}
                </code>
              </DetailItem>
              <DetailItem label="S3 / storage link" fullWidth>
                <div className="flex items-center gap-2">
                  <a
                    href={asset.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex min-w-0 flex-1 items-center gap-1 text-xs text-primary hover:underline"
                  >
                    <span className="min-w-0 truncate">{asset.url}</span>
                    <ExternalLink className="size-3 shrink-0" />
                  </a>
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={() => void copyLink()}
                  >
                    {copied ? <Check /> : <Copy />}
                    {copied ? 'Copied' : 'Copy link'}
                  </Button>
                </div>
              </DetailItem>
            </dl>
          </>
        ) : null}

        <DialogFooter>
          {asset && onEdit ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                onOpenChange(false)
                onEdit(asset)
              }}
            >
              <Pencil />
              Edit details
            </Button>
          ) : null}
          <DialogClose asChild>
            <Button type="button">Close</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
