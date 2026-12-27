import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'

import {
  createDepartment,
  createDesignation,
  deleteDepartment,
  deleteDesignation,
  listDepartments,
  listDesignations,
  updateDepartment,
  updateDesignation,
} from '@/api/access'
import { errorMessage } from '@/api/client'
import { DeleteConfirmDialog } from '@/components/access/delete-confirm-dialog'
import { NameEditDialog } from '@/components/access/name-edit-dialog'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import type { NamedRef } from '@/pages/access/access-data'

interface TaxonomyConfig {
  title: string
  singular: string
  description: string
  list: (signal?: AbortSignal) => Promise<{ data: NamedRef[] }>
  create: (name: string) => Promise<NamedRef>
  update: (id: string, name: string) => Promise<NamedRef>
  remove: (id: string) => Promise<{ id: string }>
  inputPrefix: string
  alertPrefix: string
}

const TAXONOMY_CONFIG: Record<'department' | 'designation', TaxonomyConfig> = {
  department: {
    title: 'Departments',
    singular: 'Department',
    description: 'Create and manage departments used by users and permission rules.',
    list: listDepartments,
    create: createDepartment,
    update: updateDepartment,
    remove: deleteDepartment,
    inputPrefix: 'department',
    alertPrefix: 'department',
  },
  designation: {
    title: 'Designations',
    singular: 'Designation',
    description: 'Create and manage designations used by users and permission rules.',
    list: listDesignations,
    create: createDesignation,
    update: updateDesignation,
    remove: deleteDesignation,
    inputPrefix: 'designation',
    alertPrefix: 'designation',
  },
}

function sortItems(items: NamedRef[]): NamedRef[] {
  return [...items].sort((left, right) => left.name.localeCompare(right.name))
}

export function TaxonomyManager({ kind }: { kind: 'department' | 'designation' }) {
  const config = TAXONOMY_CONFIG[kind]
  const singular = config.singular.toLowerCase()

  const [items, setItems] = useState<NamedRef[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reloadToken, setReloadToken] = useState(0)
  const [newName, setNewName] = useState('')
  const [createError, setCreateError] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [editItem, setEditItem] = useState<NamedRef | null>(null)
  const [deleteItem, setDeleteItem] = useState<NamedRef | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    let cancelled = false

    config
      .list(controller.signal)
      .then((result) => {
        if (!cancelled) {
          setItems(sortItems(result.data))
        }
      })
      .catch((loadFailure: unknown) => {
        if (cancelled) return
        if (loadFailure instanceof DOMException && loadFailure.name === 'AbortError') {
          return
        }
        setLoadError(errorMessage(loadFailure))
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false)
        }
      })

    return () => {
      cancelled = true
      controller.abort()
    }
  }, [config, reloadToken])

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setCreateError(null)

    const trimmed = newName.trim()
    if (!trimmed) {
      setCreateError(`Enter a ${singular} name.`)
      return
    }
    if (trimmed.length > 60) {
      setCreateError(`${config.singular} name must be 60 characters or fewer.`)
      return
    }

    setCreating(true)
    try {
      const created = await config.create(trimmed)
      setItems((current) => sortItems([...current, created]))
      setNewName('')
    } catch (createFailure) {
      setCreateError(errorMessage(createFailure))
    } finally {
      setCreating(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteItem) return
    await config.remove(deleteItem.id)
    setItems((current) => current.filter((item) => item.id !== deleteItem.id))
    setDeleteItem(null)
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <div className="space-y-1">
        <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
          Access Control
        </p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{config.title}</h1>
        <p className="text-sm text-muted-foreground">{config.description}</p>
      </div>

      {loadError ? (
        <Alert variant="destructive">
          <AlertTitle>Could not load {config.title.toLowerCase()}</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center gap-3">
            {loadError}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setLoading(true)
                setLoadError(null)
                setReloadToken((token) => token + 1)
              }}
            >
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      <section className="space-y-4 rounded-xl border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold">{config.title}</h2>
          <Badge variant="secondary">
            {items.length} {items.length === 1 ? singular : config.title.toLowerCase()}
          </Badge>
        </div>

        <form className="space-y-1.5" onSubmit={handleCreate}>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              value={newName}
              onChange={(event) => {
                setNewName(event.target.value)
                setCreateError(null)
              }}
              placeholder={`Add new ${singular}`}
              aria-label={`New ${singular} name`}
              aria-invalid={Boolean(createError) || undefined}
              aria-describedby={createError ? `${config.inputPrefix}-create-error` : undefined}
            />
            <Button type="submit" disabled={creating}>
              <Plus />
              {creating ? 'Adding...' : `Add ${singular.toLowerCase()}`}
            </Button>
          </div>
          {createError ? (
            <p
              id={`${config.inputPrefix}-create-error`}
              role="alert"
              className="text-xs text-destructive"
            >
              {createError}
            </p>
          ) : null}
        </form>

        {loading && items.length === 0 ? (
          <div className="space-y-2">
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className="h-11 w-full rounded-lg" />
            ))}
          </div>
        ) : items.length > 0 ? (
          <ul className="divide-y rounded-lg border">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
              >
                <span className="text-sm font-medium break-words">{item.name}</span>
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setEditItem(item)}
                  >
                    <Pencil />
                    Edit
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={() => setDeleteItem(item)}
                  >
                    <Trash2 />
                    Delete
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        ) : !loadError ? (
          <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
            No {config.title.toLowerCase()} yet.
          </div>
        ) : null}
      </section>

      {editItem ? (
        <NameEditDialog
          key={editItem.id}
          open
          onOpenChange={(open) => {
            if (!open) setEditItem(null)
          }}
          title={`Edit ${singular}`}
          description={`Rename this ${singular}. Users and permission rules will show the new name.`}
          label={config.singular}
          initialName={editItem.name}
          inputIdPrefix={`${config.inputPrefix}-edit`}
          onSubmit={async (name) => {
            const saved = await config.update(editItem.id, name)
            setItems((current) =>
              sortItems(current.map((item) => (item.id === saved.id ? saved : item))),
            )
            setEditItem(null)
          }}
        />
      ) : null}

      {deleteItem ? (
        <DeleteConfirmDialog
          key={deleteItem.id}
          open
          onOpenChange={(open) => {
            if (!open) setDeleteItem(null)
          }}
          title={`Delete ${singular}`}
          description={`Delete “${deleteItem.name}” from ${config.title.toLowerCase()}? ${config.title} in use by users or permission rules cannot be deleted.`}
          alertId={`${config.alertPrefix}-delete-alert`}
          onConfirm={handleDelete}
        />
      ) : null}
    </div>
  )
}
