import { Plus, RefreshCw } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'

import { errorMessage } from '@/api/client'
import {
  createProductAudience,
  createProductTheme,
  listProductAudiences,
  listProductThemes,
} from '@/api/products'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import type { ProductOption } from '@/pages/products/product-data'

interface ProductOptionsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onUpdated?: (audiences: ProductOption[], themes: ProductOption[]) => void
}

type OptionKind = 'audiences' | 'themes'

export function ProductOptionsDialog({
  open,
  onOpenChange,
  onUpdated,
}: ProductOptionsDialogProps) {
  const [audiences, setAudiences] = useState<ProductOption[]>([])
  const [themes, setThemes] = useState<ProductOption[]>([])
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reloadToken, setReloadToken] = useState(0)
  const [newAudience, setNewAudience] = useState('')
  const [newTheme, setNewTheme] = useState('')
  const [adding, setAdding] = useState<OptionKind | null>(null)
  const [audienceError, setAudienceError] = useState<string | null>(null)
  const [themeError, setThemeError] = useState<string | null>(null)
  const onUpdatedRef = useRef(onUpdated)

  useEffect(() => {
    onUpdatedRef.current = onUpdated
  }, [onUpdated])

  useEffect(() => {
    if (!open) return
    const controller = new AbortController()
    let cancelled = false
    setLoading(true)
    setLoadError(null)
    setAudienceError(null)
    setThemeError(null)
    Promise.all([
      listProductAudiences(controller.signal),
      listProductThemes(controller.signal),
    ])
      .then(([audienceResult, themeResult]) => {
        if (cancelled) return
        setAudiences(audienceResult.data)
        setThemes(themeResult.data)
        onUpdatedRef.current?.(audienceResult.data, themeResult.data)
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
  }, [open, reloadToken])

  useEffect(() => {
    if (!open) {
      setNewAudience('')
      setNewTheme('')
      setAudienceError(null)
      setThemeError(null)
    }
  }, [open])

  const handleAdd = async (kind: OptionKind, event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const value = kind === 'audiences' ? newAudience : newTheme
    const name = value.trim()
    const setError = kind === 'audiences' ? setAudienceError : setThemeError
    setError(null)
    if (!name) {
      setError(kind === 'audiences' ? 'Enter an audience name.' : 'Enter a theme name.')
      return
    }
    if (name.length > 60) {
      setError('Name must be 60 characters or fewer.')
      return
    }
    setAdding(kind)
    try {
      let nextAudiences = audiences
      let nextThemes = themes
      if (kind === 'audiences') {
        const created = await createProductAudience(name)
        nextAudiences = [...audiences, created].sort((left, right) => left.sortOrder - right.sortOrder)
        setAudiences(nextAudiences)
        setNewAudience('')
      } else {
        const created = await createProductTheme(name)
        nextThemes = [...themes, created].sort((left, right) => left.sortOrder - right.sortOrder)
        setThemes(nextThemes)
        setNewTheme('')
      }
      onUpdatedRef.current?.(nextAudiences, nextThemes)
    } catch (createFailure) {
      setError(errorMessage(createFailure))
    } finally {
      setAdding(null)
    }
  }

  const renderOptions = (options: ProductOption[]) => (
    <div className="flex flex-wrap gap-1.5">
      {options.map((option) => (
        <Badge key={option.id} variant="outline" className="font-normal">
          {option.name}
        </Badge>
      ))}
    </div>
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Manage product options</DialogTitle>
          <DialogDescription>
            Add to “Who it's for” audiences and Product Themes here. New options appear in the
            product form immediately, and can be reused across every product.
          </DialogDescription>
        </DialogHeader>

        {loadError ? (
          <Alert variant="destructive">
            <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
              <span>{loadError}</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setReloadToken((token) => token + 1)}
              >
                <RefreshCw />
                Try again
              </Button>
            </AlertDescription>
          </Alert>
        ) : null}

        {loading ? (
          <div className="grid gap-5 md:grid-cols-2">
            <div className="space-y-3">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-9 w-full" />
            </div>
            <div className="space-y-3">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-9 w-full" />
            </div>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            <section className="space-y-3 rounded-lg border p-3">
              <div>
                <h3 className="text-sm font-semibold">Who it's for</h3>
                <p className="text-xs text-muted-foreground">
                  Audiences shown as multi-select choices on products.
                </p>
              </div>
              {audiences.length > 0 ? (
                renderOptions(audiences)
              ) : (
                <p className="text-xs text-muted-foreground">No audience options yet.</p>
              )}
              <form className="space-y-1.5" onSubmit={(event) => handleAdd('audiences', event)}>
                <Label htmlFor="new-product-audience">Add audience</Label>
                <div className="flex gap-2">
                  <Input
                    id="new-product-audience"
                    value={newAudience}
                    onChange={(event) => setNewAudience(event.target.value)}
                    placeholder="e.g. Solo Women"
                    maxLength={60}
                    disabled={adding !== null}
                    aria-invalid={audienceError ? true : undefined}
                  />
                  <Button
                    type="submit"
                    variant="outline"
                    disabled={adding !== null || !newAudience.trim()}
                  >
                    <Plus />
                    Add
                  </Button>
                </div>
                {audienceError ? (
                  <p className="text-xs text-destructive">{audienceError}</p>
                ) : null}
              </form>
            </section>

            <section className="space-y-3 rounded-lg border p-3">
              <div>
                <h3 className="text-sm font-semibold">Product Theme</h3>
                <p className="text-xs text-muted-foreground">
                  Themes shown as multi-select choices on products.
                </p>
              </div>
              {themes.length > 0 ? (
                renderOptions(themes)
              ) : (
                <p className="text-xs text-muted-foreground">No theme options yet.</p>
              )}
              <form className="space-y-1.5" onSubmit={(event) => handleAdd('themes', event)}>
                <Label htmlFor="new-product-theme">Add theme</Label>
                <div className="flex gap-2">
                  <Input
                    id="new-product-theme"
                    value={newTheme}
                    onChange={(event) => setNewTheme(event.target.value)}
                    placeholder="e.g. Beach Escapes"
                    maxLength={60}
                    disabled={adding !== null}
                    aria-invalid={themeError ? true : undefined}
                  />
                  <Button
                    type="submit"
                    variant="outline"
                    disabled={adding !== null || !newTheme.trim()}
                  >
                    <Plus />
                    Add
                  </Button>
                </div>
                {themeError ? (
                  <p className="text-xs text-destructive">{themeError}</p>
                ) : null}
              </form>
            </section>
          </div>
        )}

        <DialogFooter>
          <Button type="button" onClick={() => onOpenChange(false)}>
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
