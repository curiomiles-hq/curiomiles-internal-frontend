import { Archive, Pencil, Plus, Power } from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'

import { errorMessage } from '@/api/client'
import {
  createDestinationCategory,
  listDestinationCategories,
  updateDestinationCategory,
} from '@/api/destinations'
import { useAuth } from '@/auth/auth-context'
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
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { formatDate, type DestinationCategory } from './destination-data'

interface CategoryFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  category: DestinationCategory | null
  categories: DestinationCategory[]
  onSaved: (category: DestinationCategory) => void
}

function CategoryFormDialog({
  open,
  onOpenChange,
  category,
  categories,
  onSaved,
}: CategoryFormDialogProps) {
  const [name, setName] = useState('')
  const [parentId, setParentId] = useState('none')
  const [description, setDescription] = useState('')
  const [sortOrder, setSortOrder] = useState('0')
  const [active, setActive] = useState('true')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldError, setFieldError] = useState<string | undefined>()

  useEffect(() => {
    if (!open) return
    setError(null)
    setFieldError(undefined)
    setName(category?.name ?? '')
    setParentId(category?.parentId ?? 'none')
    setDescription(category?.description ?? '')
    setSortOrder(String(category?.sortOrder ?? 0))
    setActive(String(category?.isActive ?? true))
  }, [category, open])

  const parentOptions = categories.filter(
    (item) => item.id !== category?.id && !item.parentId,
  )

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setFieldError(undefined)
    const trimmed = name.trim()
    if (!trimmed) {
      setFieldError('Enter a category name.')
      return
    }
    if (trimmed.length > 80) {
      setFieldError('Category name must be 80 characters or fewer.')
      return
    }
    const parsedSort = Number(sortOrder)
    if (!Number.isInteger(parsedSort)) {
      setFieldError('Sort order must be a whole number.')
      return
    }
    setSaving(true)
    try {
      const payload = {
        name: trimmed,
        parentId: parentId === 'none' ? null : parentId,
        description: description.trim(),
        isActive: active === 'true',
        sortOrder: parsedSort,
      }
      const saved = category
        ? await updateDestinationCategory(category.id, payload)
        : await createDestinationCategory(payload)
      onSaved(saved)
    } catch (saveError) {
      setError(errorMessage(saveError))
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
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {category ? 'Edit category' : 'New category'}
          </DialogTitle>
          <DialogDescription>
            Categories and subcategories are independent of GeoNames feature
            codes.
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={handleSubmit}>
          {error ? (
            <Alert variant="destructive">
              <AlertTitle>Could not save category</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}
          <div className="space-y-1.5">
            <Label htmlFor="category-name">Name *</Label>
            <Input
              id="category-name"
              value={name}
              onChange={(event) => {
                setName(event.target.value)
                setFieldError(undefined)
              }}
              aria-invalid={Boolean(fieldError) || undefined}
              autoFocus
            />
            {fieldError ? (
              <p role="alert" className="text-xs text-destructive">
                {fieldError}
              </p>
            ) : null}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Parent category</Label>
              <Select value={parentId} onValueChange={setParentId}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None (top-level)</SelectItem>
                  {parentOptions.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={active} onValueChange={setActive}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="true">Active</SelectItem>
                  <SelectItem value="false">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="category-sort">Sort order</Label>
              <Input
                id="category-sort"
                type="number"
                value={sortOrder}
                onChange={(event) => setSortOrder(event.target.value)}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="category-description">Description</Label>
              <Textarea
                id="category-description"
                rows={3}
                maxLength={500}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={saving}>
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" disabled={saving}>
              {saving
                ? 'Saving...'
                : category
                  ? 'Save changes'
                  : 'Create category'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function DestinationCategoriesPage() {
  const { can } = useAuth()
  const canManage = can('destination.category.manage')
  const [categories, setCategories] = useState<DestinationCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadToken, setReloadToken] = useState(0)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<DestinationCategory | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    let cancelled = false
    setLoading(true)
    setError(null)
    listDestinationCategories(true, controller.signal)
      .then((result) => {
        if (!cancelled) setCategories(result.data)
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

  const childrenByParent = useMemo(() => {
    const map = new Map<string, DestinationCategory[]>()
    for (const category of categories) {
      if (!category.parentId) continue
      const list = map.get(category.parentId) ?? []
      list.push(category)
      map.set(category.parentId, list)
    }
    return map
  }, [categories])

  const orderedRows = useMemo(() => {
    const rows: Array<{ category: DestinationCategory; depth: number }> = []
    const tops = categories.filter((item) => !item.parentId)
    const append = (category: DestinationCategory, depth: number) => {
      rows.push({ category, depth })
      for (const child of childrenByParent.get(category.id) ?? []) {
        append(child, depth + 1)
      }
    }
    for (const top of tops) append(top, 0)
    const seen = new Set(rows.map((row) => row.category.id))
    for (const category of categories) {
      if (!seen.has(category.id)) rows.push({ category, depth: 0 })
    }
    return rows
  }, [categories, childrenByParent])

  const handleToggle = async (category: DestinationCategory) => {
    setBusyId(category.id)
    setError(null)
    try {
      const updated = await updateDestinationCategory(category.id, {
        isActive: !category.isActive,
      })
      setCategories((current) =>
        current.map((item) => (item.id === category.id ? updated : item)),
      )
    } catch (toggleError) {
      setError(errorMessage(toggleError))
    } finally {
      setBusyId(null)
    }
  }

  const handleSaved = (saved: DestinationCategory) => {
    setDialogOpen(false)
    setEditing(null)
    setCategories((current) => {
      const exists = current.some((item) => item.id === saved.id)
      return exists
        ? current.map((item) => (item.id === saved.id ? saved : item))
        : [...current, saved]
    })
    setReloadToken((token) => token + 1)
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
            Destination
          </p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Categories
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage the internal destination taxonomy and subcategories.
          </p>
        </div>
        {canManage ? (
          <Button
            type="button"
            onClick={() => {
              setEditing(null)
              setDialogOpen(true)
            }}
          >
            <Plus />
            New category
          </Button>
        ) : null}
      </div>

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
        <CardContent className="p-0">
          {loading && categories.length === 0 ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 6 }, (_, index) => (
                <Skeleton key={index} className="h-10 w-full" />
              ))}
            </div>
          ) : orderedRows.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">
              No categories yet. Run the category seed or create a category.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Parent</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Sort order</TableHead>
                  <TableHead>Updated</TableHead>
                  {canManage ? (
                    <TableHead className="text-right">Actions</TableHead>
                  ) : null}
                </TableRow>
              </TableHeader>
              <TableBody>
                {orderedRows.map(({ category, depth }) => (
                  <TableRow key={category.id}>
                    <TableCell>
                      <span
                        className="inline-flex items-center gap-2 font-medium"
                        style={{ paddingLeft: `${depth * 1.25}rem` }}
                      >
                        {depth > 0 ? (
                          <span className="text-muted-foreground">↳</span>
                        ) : null}
                        {category.name}
                      </span>
                    </TableCell>
                    <TableCell>{category.parentName ?? '—'}</TableCell>
                    <TableCell className="max-w-72 truncate text-sm text-muted-foreground">
                      {category.description || '—'}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={category.isActive ? 'default' : 'secondary'}
                      >
                        {category.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {category.sortOrder}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                      {formatDate(category.updatedAt)}
                    </TableCell>
                    {canManage ? (
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label="Edit category"
                            onClick={() => {
                              setEditing(category)
                              setDialogOpen(true)
                            }}
                          >
                            <Pencil />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={
                              category.isActive
                                ? 'Deactivate category'
                                : 'Activate category'
                            }
                            disabled={busyId === category.id}
                            onClick={() => void handleToggle(category)}
                          >
                            {category.isActive ? <Archive /> : <Power />}
                          </Button>
                        </div>
                      </TableCell>
                    ) : null}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <CategoryFormDialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open)
          if (!open) setEditing(null)
        }}
        category={editing}
        categories={categories}
        onSaved={handleSaved}
      />
    </div>
  )
}
