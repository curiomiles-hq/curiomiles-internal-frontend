import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'

import { errorMessage } from '@/api/client'
import { createSupplyOption, listSupplyOptions } from '@/api/supply-options'
import { SupplyOptionDeleteDialog } from '@/components/supply/supply-option-delete-dialog'
import { SupplyOptionEditDialog } from '@/components/supply/supply-option-edit-dialog'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import {
  SUPPLY_OPTION_TABS,
  type SupplyOptionCategory,
  type SupplyOptionItem,
  type SupplyOptionRef,
  type SupplyOptionsGroups,
} from './supply-option-data'

function tabForCategory(category: SupplyOptionCategory) {
  return SUPPLY_OPTION_TABS.find((tab) => tab.category === category)!
}

function sortOptions(options: SupplyOptionRef[]): SupplyOptionRef[] {
  return [...options].sort((left, right) => left.name.localeCompare(right.name))
}

function updateGroup(
  groups: SupplyOptionsGroups,
  category: SupplyOptionCategory,
  update: (options: SupplyOptionRef[]) => SupplyOptionRef[],
): SupplyOptionsGroups {
  const tab = tabForCategory(category)
  return {
    ...groups,
    [tab.groupKey]: sortOptions(update(groups[tab.groupKey])),
  }
}

export function SupplyOptionsPage() {
  const [searchParams] = useSearchParams()
  const requestedCategory = searchParams.get('category')
  const initialCategory = SUPPLY_OPTION_TABS.some(
    (tab) => tab.category === requestedCategory,
  )
    ? (requestedCategory as SupplyOptionCategory)
    : 'stay_type'
  const [groups, setGroups] = useState<SupplyOptionsGroups | null>(null)
  const [activeCategory, setActiveCategory] =
    useState<SupplyOptionCategory>(initialCategory)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reloadToken, setReloadToken] = useState(0)
  const [newName, setNewName] = useState('')
  const [createError, setCreateError] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [editOption, setEditOption] = useState<SupplyOptionRef | null>(null)
  const [deleteOption, setDeleteOption] = useState<SupplyOptionRef | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    let cancelled = false

    listSupplyOptions(controller.signal)
      .then((result) => {
        if (!cancelled) {
          setGroups(result.data)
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
  }, [reloadToken])

  const activeTab = tabForCategory(activeCategory)
  const activeOptions = groups ? groups[activeTab.groupKey] : []

  const handleTabChange = (category: SupplyOptionCategory) => {
    setActiveCategory(category)
    setNewName('')
    setCreateError(null)
  }

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setCreateError(null)

    const trimmed = newName.trim()
    if (!trimmed) {
      setCreateError('Enter an option name.')
      return
    }
    if (trimmed.length > 60) {
      setCreateError('Option name must be 60 characters or fewer.')
      return
    }

    setCreating(true)
    try {
      const created = await createSupplyOption(activeCategory, trimmed)
      setGroups((current) =>
        current
          ? updateGroup(current, activeCategory, (options) => [...options, created])
          : current,
      )
      setNewName('')
    } catch (createFailure) {
      setCreateError(errorMessage(createFailure))
    } finally {
      setCreating(false)
    }
  }

  const handleSaved = (saved: SupplyOptionItem) => {
    setGroups((current) =>
      current
        ? updateGroup(current, saved.category, (options) =>
            options.map((option) =>
              option.id === saved.id ? { id: saved.id, name: saved.name } : option,
            ),
          )
        : current,
    )
    setEditOption(null)
  }

  const handleDeleted = (id: string) => {
    setGroups((current) =>
      current
        ? updateGroup(current, activeCategory, (options) =>
            options.filter((option) => option.id !== id),
          )
        : current,
    )
    setDeleteOption(null)
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <div className="space-y-1">
        <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
          Supply
        </p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Supply Options</h1>
        <p className="text-sm text-muted-foreground">
          Manage the option lists used by stays, transport, and activities.
        </p>
      </div>

      {loadError ? (
        <Alert variant="destructive">
          <AlertTitle>Could not load supply options</AlertTitle>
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

      <div
        role="tablist"
        aria-label="Supply option categories"
        className="flex flex-wrap gap-1.5 rounded-xl border bg-card p-1.5"
      >
        {SUPPLY_OPTION_TABS.map((tab) => {
          const selected = tab.category === activeCategory
          const count = groups ? groups[tab.groupKey].length : null
          return (
            <button
              key={tab.category}
              id={`supply-option-tab-${tab.category}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls="supply-option-panel"
              onClick={() => handleTabChange(tab.category)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
                selected
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
            >
              {tab.label}
              {count !== null ? (
                <span
                  className={cn(
                    'rounded-full px-1.5 text-xs',
                    selected
                      ? 'bg-primary-foreground/20 text-primary-foreground'
                      : 'bg-muted-foreground/15 text-muted-foreground',
                  )}
                >
                  {count}
                </span>
              ) : null}
            </button>
          )
        })}
      </div>

      <section
        id="supply-option-panel"
        role="tabpanel"
        aria-labelledby={`supply-option-tab-${activeCategory}`}
        className="space-y-4 rounded-xl border bg-card p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold">{activeTab.label}</h2>
            <p className="text-xs text-muted-foreground">
              Add, rename, or remove {activeTab.label.toLowerCase()} options.
            </p>
          </div>
          <Badge variant="secondary">
            {activeOptions.length} {activeOptions.length === 1 ? 'option' : 'options'}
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
              placeholder={`Add new ${activeTab.label.toLowerCase().replace(/s$/, '')}`}
              aria-label={`New ${activeTab.label.toLowerCase()} option`}
              aria-invalid={Boolean(createError) || undefined}
              aria-describedby={createError ? 'supply-option-create-error' : undefined}
            />
            <Button type="submit" disabled={creating}>
              <Plus />
              {creating ? 'Adding...' : 'Add option'}
            </Button>
          </div>
          {createError ? (
            <p id="supply-option-create-error" role="alert" className="text-xs text-destructive">
              {createError}
            </p>
          ) : null}
        </form>

        {loading && !groups ? (
          <div className="space-y-2">
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className="h-11 w-full rounded-lg" />
            ))}
          </div>
        ) : activeOptions.length > 0 ? (
          <ul className="divide-y rounded-lg border">
            {activeOptions.map((option) => (
              <li
                key={option.id}
                className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
              >
                <span className="text-sm font-medium break-words">{option.name}</span>
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setEditOption(option)}
                  >
                    <Pencil />
                    Edit
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={() => setDeleteOption(option)}
                  >
                    <Trash2 />
                    Delete
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        ) : groups ? (
          <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
            No options in {activeTab.label.toLowerCase()} yet.
          </div>
        ) : null}
      </section>

      {editOption ? (
        <SupplyOptionEditDialog
          key={editOption.id}
          open
          onOpenChange={(open) => {
            if (!open) setEditOption(null)
          }}
          option={editOption}
          categoryLabel={activeTab.label}
          onSaved={handleSaved}
        />
      ) : null}

      {deleteOption ? (
        <SupplyOptionDeleteDialog
          key={deleteOption.id}
          open
          onOpenChange={(open) => {
            if (!open) setDeleteOption(null)
          }}
          option={deleteOption}
          categoryLabel={activeTab.label}
          onDeleted={handleDeleted}
        />
      ) : null}
    </div>
  )
}
