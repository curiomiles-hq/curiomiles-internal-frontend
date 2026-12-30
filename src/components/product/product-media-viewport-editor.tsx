import {
  ArrowDown,
  ArrowUp,
  Film,
  Images,
  Monitor,
  Smartphone,
  Star,
  Trash2,
} from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { formatAspectRatio, formatDimensions, formatDuration } from '@/lib/media-info'
import { cn } from '@/lib/utils'
import {
  PRODUCT_MEDIA_COVER_LABELS,
  PRODUCT_MEDIA_MAX_CAROUSEL_IMAGES,
  PRODUCT_MEDIA_MAX_IMAGES,
  type ProductMediaAsset,
  type ProductMediaCoverForm,
  type ProductMediaViewportForm,
  type ProductMediaViewportKey,
} from '@/pages/products/product-data'

interface ProductMediaViewportEditorProps {
  viewport: ProductMediaViewportKey
  content: ProductMediaViewportForm
  errors?: { items?: string; cover?: string }
  disabled?: boolean
  onAddImages: () => void
  onChooseVideoCover: () => void
  onChange: (next: ProductMediaViewportForm) => void
}

function deriveImageCover(
  mediaIds: string[],
  items: ProductMediaAsset[],
): ProductMediaCoverForm | null {
  const wanted = new Set(mediaIds)
  const ordered = items.filter((item) => wanted.has(item.id)).slice(0, PRODUCT_MEDIA_MAX_CAROUSEL_IMAGES)
  if (ordered.length === 0) return null
  return {
    type: ordered.length === 1 ? 'single_image' : 'image_carousel',
    mediaIds: ordered.map((item) => item.id),
    assets: ordered.map((item) => ({ ...item })),
  }
}

export function ProductMediaViewportEditor({
  viewport,
  content,
  errors,
  disabled,
  onAddImages,
  onChooseVideoCover,
  onChange,
}: ProductMediaViewportEditorProps) {
  const label = viewport === 'desktop' ? 'Desktop' : 'Mobile'
  const lowerLabel = label.toLowerCase()
  const Icon = viewport === 'desktop' ? Monitor : Smartphone
  const cover = content.cover
  const imageCoverIds =
    cover && cover.type !== 'video' ? cover.mediaIds : []
  const imageCoverSet = new Set(imageCoverIds)
  const imageCoverCount = imageCoverIds.length
  const carouselLimitReached = imageCoverCount >= PRODUCT_MEDIA_MAX_CAROUSEL_IMAGES

  const toggleImageCover = (asset: ProductMediaAsset) => {
    let nextIds: string[]
    if (cover && cover.type !== 'video') {
      if (imageCoverSet.has(asset.id)) {
        nextIds = imageCoverIds.filter((id) => id !== asset.id)
      } else {
        if (carouselLimitReached) return
        nextIds = [...imageCoverIds, asset.id]
      }
    } else {
      nextIds = [asset.id]
    }
    onChange({ ...content, cover: deriveImageCover(nextIds, content.items) })
  }

  const clearCover = () => {
    onChange({ ...content, cover: null })
  }

  const removeItem = (index: number) => {
    const removedId = content.items[index]?.id
    if (!removedId) return
    const nextItems = content.items.filter((_, itemIndex) => itemIndex !== index)
    let nextCover = cover
    if (cover && cover.type !== 'video') {
      nextCover = deriveImageCover(
        cover.mediaIds.filter((id) => id !== removedId),
        nextItems,
      )
    }
    onChange({ ...content, items: nextItems, cover: nextCover })
  }

  const moveItem = (index: number, direction: -1 | 1) => {
    const target = index + direction
    if (target < 0 || target >= content.items.length) return
    const nextItems = [...content.items]
    const [moved] = nextItems.splice(index, 1)
    nextItems.splice(target, 0, moved)
    let nextCover = cover
    if (cover && cover.type !== 'video') {
      nextCover = deriveImageCover(cover.mediaIds, nextItems)
    }
    onChange({ ...content, items: nextItems, cover: nextCover })
  }

  return (
    <section aria-label={`${label} media`} className="space-y-3">
      <Card>
        <CardContent className="space-y-5 p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                <Icon className="size-4" />
              </span>
              <div>
                <h2 id={`product-media-${viewport}-heading`} className="text-base font-semibold">
                  {label} Images
                </h2>
                <p className="text-sm text-muted-foreground">
                  {viewport === 'desktop'
                    ? 'Add wide images for the desktop website and choose the desktop cover.'
                    : 'Add portrait or mobile-friendly images for mobile and choose the mobile cover.'}
                </p>
              </div>
            </div>
            <Badge variant="secondary">
              {content.items.length} {content.items.length === 1 ? 'image' : 'images'}
            </Badge>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onAddImages}
              disabled={disabled || content.items.length >= PRODUCT_MEDIA_MAX_IMAGES}
            >
              <Images />
              Add {label} Images
            </Button>
          </div>
          {content.items.length >= PRODUCT_MEDIA_MAX_IMAGES ? (
            <p className="text-xs text-muted-foreground">
              Up to {PRODUCT_MEDIA_MAX_IMAGES} images can be added for {lowerLabel}.
            </p>
          ) : null}
          {errors?.items ? (
            <p role="alert" className="text-xs text-destructive">
              {errors.items}
            </p>
          ) : null}

          <div
            className={cn(
              'space-y-3 rounded-xl border p-4',
              errors?.cover ? 'border-destructive/60 bg-destructive/5' : 'bg-muted/20',
            )}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Star className="size-4 text-primary" />
                  <h3 className="text-sm font-semibold">{label} cover</h3>
                  <Badge variant={cover ? 'default' : 'outline'}>
                    {cover ? PRODUCT_MEDIA_COVER_LABELS[cover.type] : 'Required'}
                  </Badge>
                </div>
                <p className="max-w-2xl text-xs text-muted-foreground">
                  Select one image below for a single image cover, or select multiple images
                  (up to {PRODUCT_MEDIA_MAX_CAROUSEL_IMAGES}) for an image carousel cover.
                  You can also choose a single video from Media Gallery as the {lowerLabel}{' '}
                  cover.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onChooseVideoCover}
                  disabled={disabled}
                >
                  <Film />
                  {cover?.type === 'video' ? 'Replace Video Cover' : 'Choose Video Cover'}
                </Button>
                {cover ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={clearCover}
                    disabled={disabled}
                  >
                    Clear {label} cover
                  </Button>
                ) : null}
              </div>
            </div>

            {!cover ? (
              <div className="rounded-lg border border-dashed bg-background p-4 text-sm text-muted-foreground">
                No {lowerLabel} cover selected yet. Select an image below or choose a video
                cover.
              </div>
            ) : cover.type === 'video' ? (
              <div className="flex flex-col gap-3 rounded-lg border bg-background p-3 sm:flex-row sm:items-center">
                <div className="w-full overflow-hidden rounded-lg border bg-black sm:w-64">
                  {cover.assets[0]?.url ? (
                    <video
                      src={cover.assets[0].url}
                      controls
                      playsInline
                      preload="metadata"
                      className="aspect-video w-full object-cover"
                    />
                  ) : (
                    <div className="grid aspect-video w-full place-items-center text-xs text-muted-foreground">
                      Video unavailable
                    </div>
                  )}
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary">
                      <Film />
                      Single video cover
                    </Badge>
                  </div>
                  <p className="text-sm font-medium break-words">
                    {cover.assets[0]?.title ?? 'Video cover'}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {cover.assets[0]?.url
                      ? [
                          formatDimensions(
                            cover.assets[0].width,
                            cover.assets[0].height,
                          ),
                          formatAspectRatio(
                            cover.assets[0].width,
                            cover.assets[0].height,
                          ),
                          formatDuration(cover.assets[0].durationSeconds),
                        ].join(' · ')
                      : 'Choose another video from Media Gallery.'}
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="secondary">
                    <Star />
                    {cover.type === 'single_image'
                      ? 'Single image cover'
                      : `Image carousel cover (${cover.mediaIds.length} images)`}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    Cover order follows the image order below.
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {cover.assets.map((asset, index) => (
                    <div
                      key={asset.id}
                      className="relative w-28 overflow-hidden rounded-lg border bg-muted"
                    >
                      {asset.url ? (
                        <img
                          src={asset.url}
                          alt={asset.alt || asset.title}
                          className="aspect-[16/9] w-full object-cover"
                        />
                      ) : (
                        <div className="grid aspect-[16/9] w-full place-items-center text-[10px] text-muted-foreground">
                          Image unavailable
                        </div>
                      )}
                      {cover.mediaIds.length > 1 ? (
                        <span className="absolute top-1 left-1 rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-medium text-primary-foreground">
                          {index + 1}
                        </span>
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>
            )}
            {errors?.cover ? (
              <p role="alert" className="text-xs text-destructive">
                {errors.cover}
              </p>
            ) : null}
          </div>

          {content.items.length === 0 ? (
            <div className="rounded-lg border border-dashed p-5 text-center text-sm text-muted-foreground">
              No {lowerLabel} images yet. Use Add {label} Images to select from
              Media Gallery or upload new images.
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {content.items.map((asset, index) => {
                  const coverOrder = imageCoverSet.has(asset.id)
                    ? imageCoverIds.indexOf(asset.id)
                    : null
                  const isCoverImage = coverOrder !== null
                  const caption =
                    imageCoverCount > 1
                      ? `Cover ${coverOrder !== null ? coverOrder + 1 : ''}`.trim()
                      : 'Cover'
                  return (
                    <div
                      key={asset.id}
                      data-media-id={asset.id}
                      className={cn(
                        'overflow-hidden rounded-xl border bg-background transition-colors',
                        isCoverImage
                          ? 'border-primary ring-1 ring-primary/40'
                          : 'border-border',
                      )}
                    >
                      <div className="relative aspect-[16/9] bg-muted">
                        {asset.url ? (
                          <img
                            src={asset.url}
                            alt={asset.alt || asset.title}
                            loading="lazy"
                            className="size-full object-cover"
                          />
                        ) : (
                          <div className="grid size-full place-items-center text-xs text-muted-foreground">
                            Image unavailable
                          </div>
                        )}
                        {isCoverImage ? (
                          <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[11px] font-medium text-primary-foreground">
                            <Star className="size-3" />
                            {caption}
                          </span>
                        ) : null}
                      </div>
                      <div className="space-y-2.5 p-3">
                        <div className="min-w-0 space-y-0.5">
                          <p
                            className="truncate text-sm font-medium"
                            title={asset.title}
                          >
                            {asset.title}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {formatDimensions(asset.width, asset.height)} ·{' '}
                            {formatAspectRatio(asset.width, asset.height)}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Button
                            type="button"
                            variant={isCoverImage ? 'default' : 'outline'}
                            size="sm"
                            aria-pressed={isCoverImage}
                            aria-label={`${isCoverImage ? 'Remove' : 'Set'} ${lowerLabel} cover for image ${index + 1}: ${asset.title}`}
                            title={
                              !isCoverImage && carouselLimitReached
                                ? `Carousel cover supports up to ${PRODUCT_MEDIA_MAX_CAROUSEL_IMAGES} images.`
                                : undefined
                            }
                            disabled={
                              disabled || (!isCoverImage && carouselLimitReached)
                            }
                            onClick={() => toggleImageCover(asset)}
                          >
                            <Star />
                            {isCoverImage ? caption : 'Set as cover'}
                          </Button>
                          <div className="flex items-center">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Move ${lowerLabel} image ${index + 1} up`}
                              disabled={disabled || index === 0}
                              onClick={() => moveItem(index, -1)}
                            >
                              <ArrowUp />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Move ${lowerLabel} image ${index + 1} down`}
                              disabled={
                                disabled || index === content.items.length - 1
                              }
                              onClick={() => moveItem(index, 1)}
                            >
                              <ArrowDown />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Remove ${lowerLabel} image ${index + 1}`}
                              disabled={disabled}
                              onClick={() => removeItem(index)}
                            >
                              <Trash2 />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
              <p className="text-xs text-muted-foreground">
                Use the arrow buttons to change image order; carousel covers follow the same
                order.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </section>
  )
}
