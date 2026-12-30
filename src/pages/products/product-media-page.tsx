import { ArrowLeft, RefreshCw } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { ApiError, errorMessage } from '@/api/client'
import type { MediaAsset } from '@/api/media'
import { getProduct, updateProductMedia } from '@/api/products'
import { MediaPickerDialog } from '@/components/media/media-picker-dialog'
import { ProductDraftStatus, type DraftSaveState } from '@/components/product/product-draft-status'
import { ProductMediaViewportEditor } from '@/components/product/product-media-viewport-editor'
import { ProductStepperCard } from '@/components/product/product-stepper-card'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  clearProductDraft,
  productDraftKey,
  readProductDraft,
  writeProductDraft,
} from '@/lib/product-draft'
import {
  PRODUCT_MEDIA_COVER_LABELS,
  PRODUCT_MEDIA_MAX_CAROUSEL_IMAGES,
  PRODUCT_MEDIA_MAX_IMAGES,
  PRODUCT_MEDIA_VIEWPORT_KEYS,
  type Product,
  type ProductLifecycle,
  type ProductMediaAsset,
  type ProductMediaCoverForm,
  type ProductMediaForm,
  type ProductMediaPayload,
  type ProductMediaViewport,
  type ProductMediaViewportForm,
  type ProductMediaViewportKey,
} from './product-data'

function emptyViewportForm(): ProductMediaViewportForm {
  return { items: [], cover: null }
}

function emptyMediaForm(): ProductMediaForm {
  return {
    desktop: emptyViewportForm(),
    mobile: emptyViewportForm(),
  }
}

function copyAsset(asset: ProductMediaAsset): ProductMediaAsset {
  return {
    id: asset.id,
    url: asset.url,
    mediaType: asset.mediaType,
    mimeType: asset.mimeType,
    title: asset.title,
    alt: asset.alt,
    width: asset.width,
    height: asset.height,
    durationSeconds: asset.durationSeconds,
  }
}

function mediaAssetFromGallery(asset: MediaAsset): ProductMediaAsset {
  return {
    id: asset.id,
    url: asset.url,
    mediaType: asset.mediaType,
    mimeType: asset.mimeType,
    title: asset.title,
    alt: asset.alt,
    width: asset.width,
    height: asset.height,
    durationSeconds: asset.durationSeconds,
  }
}

function viewportFromDto(viewport: ProductMediaViewport): ProductMediaViewportForm {
  return {
    items: viewport.items.map(copyAsset),
    cover: viewport.cover
      ? {
          type: viewport.cover.type,
          mediaIds: [...viewport.cover.mediaIds],
          assets: viewport.cover.items.map(copyAsset),
        }
      : null,
  }
}

function formFromProduct(product: Product): ProductMediaForm {
  if (!product.media) return emptyMediaForm()
  return {
    desktop: viewportFromDto(product.media.desktop),
    mobile: viewportFromDto(product.media.mobile),
  }
}

function sanitizeAsset(
  raw: unknown,
  expectedType?: 'image' | 'video',
): ProductMediaAsset | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const record = raw as Record<string, unknown>
  const id = typeof record.id === 'string' ? record.id.trim() : ''
  if (id.length < 1 || id.length > 100) return null
  const url = typeof record.url === 'string' ? record.url : ''
  const mediaType =
    record.mediaType === 'image' || record.mediaType === 'video'
      ? record.mediaType
      : null
  if (!mediaType) return null
  if (expectedType && mediaType !== expectedType) return null
  const mimeType = typeof record.mimeType === 'string' ? record.mimeType : ''
  const title =
    typeof record.title === 'string' && record.title.trim().length > 0
      ? record.title.slice(0, 160)
      : 'Media'
  const alt = typeof record.alt === 'string' ? record.alt.slice(0, 160) : ''
  const width =
    typeof record.width === 'number' && Number.isFinite(record.width) && record.width > 0
      ? record.width
      : null
  const height =
    typeof record.height === 'number' && Number.isFinite(record.height) && record.height > 0
      ? record.height
      : null
  const durationSeconds =
    typeof record.durationSeconds === 'number' &&
    Number.isFinite(record.durationSeconds) &&
    record.durationSeconds > 0
      ? record.durationSeconds
      : null
  return {
    id,
    url,
    mediaType,
    mimeType,
    title,
    alt,
    width,
    height,
    durationSeconds,
  }
}

function sanitizeViewportForm(raw: unknown): ProductMediaViewportForm | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const record = raw as Record<string, unknown>
  if (!Array.isArray(record.items)) return null
  const items: ProductMediaAsset[] = []
  const seen = new Set<string>()
  for (const rawItem of record.items) {
    const asset = sanitizeAsset(rawItem, 'image')
    if (!asset || seen.has(asset.id)) continue
    seen.add(asset.id)
    items.push(asset)
    if (items.length >= PRODUCT_MEDIA_MAX_IMAGES) break
  }

  let cover: ProductMediaCoverForm | null = null
  const rawCover = record.cover
  if (rawCover && typeof rawCover === 'object' && !Array.isArray(rawCover)) {
    const coverRecord = rawCover as Record<string, unknown>
    const rawIds = coverRecord.mediaIds
    const mediaIds = Array.isArray(rawIds)
      ? rawIds.filter((id): id is string => typeof id === 'string' && id.length > 0)
      : []
    if (coverRecord.type === 'video') {
      const videoId = mediaIds[0]
      if (videoId) {
        const rawAssets = Array.isArray(coverRecord.assets) ? coverRecord.assets : []
        const videoAsset = rawAssets
          .map((entry) => sanitizeAsset(entry, 'video'))
          .find((asset): asset is ProductMediaAsset => Boolean(asset) && asset?.id === videoId)
        if (videoAsset) {
          cover = {
            type: 'video',
            mediaIds: [videoId],
            assets: [videoAsset],
          }
        }
      }
    } else {
      const wanted = new Set(mediaIds)
      const ordered = items
        .filter((item) => wanted.has(item.id))
        .slice(0, PRODUCT_MEDIA_MAX_CAROUSEL_IMAGES)
      if (ordered.length > 0) {
        cover = {
          type: ordered.length === 1 ? 'single_image' : 'image_carousel',
          mediaIds: ordered.map((item) => item.id),
          assets: ordered.map(copyAsset),
        }
      }
    }
  }
  return { items, cover }
}

function sanitizeMediaForm(raw: unknown): ProductMediaForm | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const record = raw as Record<string, unknown>
  const desktop = sanitizeViewportForm(record.desktop)
  const mobile = sanitizeViewportForm(record.mobile)
  if (!desktop || !mobile) return null
  return { desktop, mobile }
}

function validateMediaForm(form: ProductMediaForm): Record<string, string> {
  const errors: Record<string, string> = {}
  for (const key of PRODUCT_MEDIA_VIEWPORT_KEYS) {
    const label = key === 'desktop' ? 'Desktop' : 'Mobile'
    const lowerLabel = label.toLowerCase()
    const viewport = form[key]
    if (viewport.items.length === 0) {
      errors[`${key}.items`] = `Add at least one ${lowerLabel} image.`
    }
    if (viewport.items.length > PRODUCT_MEDIA_MAX_IMAGES) {
      errors[`${key}.items`] = `Up to ${PRODUCT_MEDIA_MAX_IMAGES} ${lowerLabel} images are allowed.`
    }
    const cover = viewport.cover
    if (!cover) {
      errors[`${key}.cover`] = `Select a ${lowerLabel} cover.`
      continue
    }
    if (cover.type === 'video') {
      const videoAsset = cover.assets[0]
      if (
        cover.mediaIds.length !== 1 ||
        !videoAsset ||
        videoAsset.id !== cover.mediaIds[0] ||
        videoAsset.mediaType !== 'video'
      ) {
        errors[`${key}.cover`] = `Choose a valid ${lowerLabel} video cover from Media Gallery.`
      }
      continue
    }
    if (cover.type !== 'single_image' && cover.type !== 'image_carousel') {
      errors[`${key}.cover`] = `Choose a valid ${lowerLabel} cover type.`
      continue
    }
    const itemIds = new Set(viewport.items.map((item) => item.id))
    if (
      cover.mediaIds.length === 0 ||
      cover.mediaIds.some((id) => !itemIds.has(id))
    ) {
      errors[`${key}.cover`] = `Select cover images from the ${lowerLabel} images list.`
      continue
    }
    if (cover.mediaIds.length > PRODUCT_MEDIA_MAX_CAROUSEL_IMAGES) {
      errors[`${key}.cover`] = `A cover can use up to ${PRODUCT_MEDIA_MAX_CAROUSEL_IMAGES} images.`
      continue
    }
    if (cover.type === 'single_image' && cover.mediaIds.length !== 1) {
      errors[`${key}.cover`] = `A single image cover must use exactly one ${lowerLabel} image.`
    }
    if (cover.type === 'image_carousel' && cover.mediaIds.length < 2) {
      errors[`${key}.cover`] = `An image carousel cover needs at least two ${lowerLabel} images.`
    }
  }
  return errors
}

function toPayload(form: ProductMediaForm): ProductMediaPayload {
  const viewportPayload = (viewport: ProductMediaViewportForm) => ({
    items: viewport.items.map((item) => item.id),
    cover: viewport.cover
      ? {
          type: viewport.cover.type,
          mediaIds: [...viewport.cover.mediaIds],
        }
      : null,
  })
  return {
    desktop: viewportPayload(form.desktop),
    mobile: viewportPayload(form.mobile),
  }
}

function mergeGalleryAssets(
  existing: ProductMediaAsset[],
  incoming: ProductMediaAsset[],
): ProductMediaAsset[] {
  const next = [...existing]
  const seen = new Set(existing.map((item) => item.id))
  for (const asset of incoming) {
    if (seen.has(asset.id)) continue
    if (next.length >= PRODUCT_MEDIA_MAX_IMAGES) break
    seen.add(asset.id)
    next.push(asset)
  }
  return next
}

export function ProductMediaPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [product, setProduct] = useState<Product | null>(null)
  const [lifecycle, setLifecycle] = useState<ProductLifecycle>('draft')
  const [form, setForm] = useState<ProductMediaForm>(() => emptyMediaForm())
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reloadToken, setReloadToken] = useState(0)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [savedNotice, setSavedNotice] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [saveState, setSaveState] = useState<DraftSaveState>('idle')
  const [saveErrorDetail, setSaveErrorDetail] = useState<string | null>(null)
  const [imagePickerViewport, setImagePickerViewport] =
    useState<ProductMediaViewportKey | null>(null)
  const [videoPickerViewport, setVideoPickerViewport] =
    useState<ProductMediaViewportKey | null>(null)

  const formRef = useRef(form)
  const editVersionRef = useRef(0)
  const draftLoadedRef = useRef(false)
  const saveTimerRef = useRef<number | null>(null)
  const saveQueueRef = useRef<Promise<boolean>>(Promise.resolve(true))

  useEffect(() => {
    formRef.current = form
  }, [form])

  useEffect(() => {
    editVersionRef.current += 1
  }, [form])

  useEffect(() => {
    if (!id) {
      setLoading(false)
      setLoadError('Product not found.')
      return
    }
    const controller = new AbortController()
    let cancelled = false
    draftLoadedRef.current = false
    setLoading(true)
    setLoadError(null)
    getProduct(id, controller.signal)
      .then((loaded) => {
        if (cancelled) return
        setProduct(loaded)
        setLifecycle(loaded.lifecycle)
        const baseForm = formFromProduct(loaded)
        const draft = readProductDraft<unknown>(productDraftKey(id, 'media'))
        const restoredForm = sanitizeMediaForm(draft)
        if (restoredForm) {
          setForm(restoredForm)
          draftLoadedRef.current = true
          setDirty(true)
          setSaveState('local')
          setSavedNotice('Restored unsaved media changes.')
        } else {
          setForm(baseForm)
          draftLoadedRef.current = true
          setDirty(false)
          setSaveState('idle')
          setSavedNotice(null)
        }
        setFieldErrors({})
        setFormError(null)
        setSaveErrorDetail(null)
      })
      .catch((loadFailure: unknown) => {
        if (cancelled) return
        if (loadFailure instanceof DOMException && loadFailure.name === 'AbortError') return
        setLoadError(errorMessage(loadFailure))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
      controller.abort()
    }
  }, [id, reloadToken])

  const markDirty = () => {
    setDirty(true)
    setSavedNotice(null)
    setFormError(null)
    setSaveState((current) => (current === 'saving' ? current : 'local'))
  }

  const updateViewport = (
    viewport: ProductMediaViewportKey,
    updater: (current: ProductMediaViewportForm) => ProductMediaViewportForm,
  ) => {
    setForm((current) => ({
      ...current,
      [viewport]: updater(current[viewport]),
    }))
    markDirty()
    setFieldErrors({})
  }

  const handleImagePickerSelect = (assets: MediaAsset[]) => {
    const viewport = imagePickerViewport
    if (!viewport) return
    const incoming = assets.map(mediaAssetFromGallery)
    updateViewport(viewport, (current) => ({
      ...current,
      items: mergeGalleryAssets(current.items, incoming),
    }))
  }

  const handleVideoPickerSelect = (assets: MediaAsset[]) => {
    const viewport = videoPickerViewport
    const video = assets[0]
    if (!viewport || !video || video.mediaType !== 'video') return
    const mapped = mediaAssetFromGallery(video)
    updateViewport(viewport, (current) => ({
      ...current,
      cover: {
        type: 'video',
        mediaIds: [mapped.id],
        assets: [mapped],
      },
    }))
  }

  const performSave = async (options: { silent: boolean }): Promise<boolean> => {
    if (!id) return false
    const snapshot = formRef.current
    const versionAtStart = editVersionRef.current
    const errors = validateMediaForm(snapshot)
    if (Object.keys(errors).length > 0) {
      if (!options.silent) {
        setFieldErrors(errors)
        setFormError(
          errors['desktop.items'] ??
            errors['desktop.cover'] ??
            errors['mobile.items'] ??
            errors['mobile.cover'] ??
            'Please fix the highlighted media fields before saving.',
        )
      }
      setSaveState('local')
      return false
    }
    setSaveState('saving')
    setSaveErrorDetail(null)
    if (!options.silent) setSaving(true)
    try {
      const updated = await updateProductMedia(id, toPayload(snapshot))
      setProduct(updated)
      setLifecycle(updated.lifecycle)
      if (editVersionRef.current === versionAtStart) {
        setDirty(false)
        clearProductDraft(productDraftKey(id, 'media'))
        setSaveState('saved')
      } else {
        setSaveState('local')
      }
      if (!options.silent) {
        setFieldErrors({})
        setFormError(null)
        setSavedNotice('Media saved.')
      }
      return true
    } catch (saveFailure) {
      if (!options.silent) {
        setFormError(errorMessage(saveFailure))
        if (saveFailure instanceof ApiError) {
          setFieldErrors({ form: saveFailure.message })
        }
      }
      setSaveState('error')
      setSaveErrorDetail(errorMessage(saveFailure))
      return false
    } finally {
      if (!options.silent) setSaving(false)
    }
  }

  const queueSave = (options: { silent: boolean }): Promise<boolean> => {
    const next = saveQueueRef.current.then(
      () => performSave(options),
      () => performSave(options),
    )
    saveQueueRef.current = next
    return next
  }

  useEffect(() => {
    if (!draftLoadedRef.current || !id || !dirty) return
    writeProductDraft(productDraftKey(id, 'media'), form)
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current)
    }
    saveTimerRef.current = window.setTimeout(() => {
      saveTimerRef.current = null
      void queueSave({ silent: true })
    }, 1000)
    return () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current)
        saveTimerRef.current = null
      }
    }
  }, [form, dirty, id])

  const leaveTo = async (path: string) => {
    if (id) {
      if (dirty) writeProductDraft(productDraftKey(id, 'media'), formRef.current)
      if (Object.keys(validateMediaForm(formRef.current)).length === 0) {
        await queueSave({ silent: true })
      }
    }
    navigate(path)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    await queueSave({ silent: false })
  }

  const handleGoToPublish = async () => {
    if (!id) return
    const saved = await queueSave({ silent: false })
    if (saved) {
      navigate(`/products/${id}/publish`)
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-5 w-72" />
        </div>
        <Skeleton className="h-20 w-full rounded-xl" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    )
  }

  if (loadError || !id) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" asChild className="-ml-2">
          <Link to="/products">
            <ArrowLeft />
            Back to Products
          </Link>
        </Button>
        <Alert variant="destructive">
          <AlertTitle>Could not load product</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>{loadError ?? 'Product not found.'}</span>
            {id ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setReloadToken((value) => value + 1)}
              >
                <RefreshCw />
                Try again
              </Button>
            ) : null}
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <Button variant="ghost" size="sm" asChild className="-ml-2">
            <Link
              to="/products"
              onClick={(event) => {
                event.preventDefault()
                void leaveTo('/products')
              }}
            >
              <ArrowLeft />
              Back to Products
            </Link>
          </Button>
          <h1 className="text-2xl font-semibold tracking-tight">Media</h1>
          <p className="text-sm text-muted-foreground">
            {product
              ? `Add desktop and mobile images and choose covers for ${product.title}.`
              : 'Add desktop and mobile images and choose covers for this product.'}
          </p>
        </div>
        <ProductDraftStatus
          state={saveState}
          errorMessage={saveErrorDetail}
          className="sm:pt-1"
        />
      </div>

      <ProductStepperCard
        currentStep={5}
        productId={id}
        lifecycle={lifecycle}
        onNavigate={(step) => {
          if (!id || step === 5) return
          void leaveTo(
            step === 1
              ? `/products/${id}/edit`
              : step === 2
                ? `/products/${id}/packages`
                : step === 3
                  ? `/products/${id}/itinerary`
                  : step === 4
                    ? `/products/${id}/inclusion-exclusion-faq`
                    : `/products/${id}/publish`,
          )
        }}
      />

      {formError ? (
        <Alert variant="destructive">
          <AlertTitle>Could not save media</AlertTitle>
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      ) : null}
      {savedNotice ? (
        <Alert>
          <AlertDescription>{savedNotice}</AlertDescription>
        </Alert>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Card>
          <CardContent className="space-y-3 p-5">
            <div>
              <h2 className="text-base font-semibold">Product media</h2>
              <p className="text-sm text-muted-foreground">
                Desktop and mobile images are managed separately. Add at least one image for
                each viewport, then choose a cover for each: a single image, multiple images
                for a carousel, or a single video from Media Gallery. Use Add Desktop Images
                or Add Mobile Images to select existing media or upload new images from the
                Media Gallery picker.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {(
                ['single_image', 'image_carousel', 'video'] as const
              ).map((type) => (
                <Badge key={type} variant="secondary">
                  {PRODUCT_MEDIA_COVER_LABELS[type]}
                  {type === 'image_carousel'
                    ? ` (2–${PRODUCT_MEDIA_MAX_CAROUSEL_IMAGES} images)`
                    : ''}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>

        {PRODUCT_MEDIA_VIEWPORT_KEYS.map((viewport) => {
          return (
            <ProductMediaViewportEditor
              key={viewport}
              viewport={viewport}
              content={form[viewport]}
              errors={{
                items: fieldErrors[`${viewport}.items`],
                cover: fieldErrors[`${viewport}.cover`],
              }}
              disabled={saving}
              onAddImages={() => setImagePickerViewport(viewport)}
              onChooseVideoCover={() => setVideoPickerViewport(viewport)}
              onChange={(next) => updateViewport(viewport, () => next)}
            />
          )
        })}

        <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-end gap-2 rounded-xl border bg-background/95 p-3 shadow-sm backdrop-blur">
          <Button type="button" variant="outline" asChild>
            <Link
              to={`/products/${id}/inclusion-exclusion-faq`}
              onClick={(event) => {
                event.preventDefault()
                void leaveTo(`/products/${id}/inclusion-exclusion-faq`)
              }}
            >
              Back to Inclusion / Exclusion / FAQ
            </Link>
          </Button>
          <Button type="submit" variant="outline" disabled={saving}>
            {saving ? 'Saving...' : 'Save Media'}
          </Button>
          <Button type="button" onClick={() => void handleGoToPublish()} disabled={saving}>
            {saving ? 'Saving...' : 'Next: Publish'}
          </Button>
        </div>
      </form>

      <MediaPickerDialog
        open={imagePickerViewport !== null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setImagePickerViewport(null)
        }}
        onSelect={handleImagePickerSelect}
        multiple
        mediaType="image"
        title={
          imagePickerViewport
            ? `Choose ${imagePickerViewport === 'desktop' ? 'Desktop' : 'Mobile'} images`
            : 'Choose product images'
        }
        description="Select multiple images from Media Gallery, or upload new images directly."
      />

      <MediaPickerDialog
        open={videoPickerViewport !== null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setVideoPickerViewport(null)
        }}
        onSelect={handleVideoPickerSelect}
        multiple={false}
        mediaType="video"
        title={
          videoPickerViewport
            ? `Choose ${videoPickerViewport === 'desktop' ? 'Desktop' : 'Mobile'} video cover`
            : 'Choose video cover'
        }
        description="Select a video from Media Gallery or upload a new video. Only one video can be used as a cover."
      />
    </div>
  )
}
