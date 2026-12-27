import { Save } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { getPermissionSettings, setPermissionRule } from '@/api/access'
import { errorMessage } from '@/api/client'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import type {
  PermissionCatalogItem,
  PermissionKey,
  PermissionSettings,
  PermissionTargetSettings,
  PermissionTargetType,
} from './access-data'

interface PermissionTargetEditorProps {
  target: PermissionTargetSettings
  targetType: PermissionTargetType
  catalog: PermissionCatalogItem[]
  onSaved: (targetType: PermissionTargetType, targetId: string, permissions: PermissionKey[]) => void
}

function PermissionTargetEditor({
  target,
  targetType,
  catalog,
  onSaved,
}: PermissionTargetEditorProps) {
  const [draft, setDraft] = useState<PermissionKey[]>(target.permissions)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  const tabItems = catalog.filter((item) => item.group === 'tab')
  const actionItems = catalog.filter((item) => item.group === 'action')
  const dirty =
    draft.length !== target.permissions.length ||
    draft.some((key, index) => key !== target.permissions[index])

  const toggle = (key: PermissionKey, checked: boolean) => {
    setSaved(false)
    setError(null)
    setDraft((current) => {
      const next = new Set(current)
      if (checked) {
        next.add(key)
        if (key === 'users.manage') next.add('users.view')
      } else {
        next.delete(key)
        if (key === 'users.view') next.delete('users.manage')
      }
      return catalog.filter((item) => next.has(item.key)).map((item) => item.key)
    })
  }

  const handleSave = async () => {
    setSaving(true)
    setError(null)
    try {
      const rule = await setPermissionRule(targetType, target.id, draft)
      setSaved(true)
      onSaved(targetType, target.id, rule.permissions)
    } catch (saveError) {
      setError(errorMessage(saveError))
    } finally {
      setSaving(false)
    }
  }

  const renderItems = (items: PermissionCatalogItem[]) => (
    <div className="grid gap-3 sm:grid-cols-2">
      {items.map((item) => (
        <label
          key={item.key}
          className="flex items-start gap-2.5 rounded-lg border p-3 transition-colors hover:bg-muted/40"
        >
          <Checkbox
            checked={draft.includes(item.key)}
            onCheckedChange={(checked) => toggle(item.key, checked === true)}
            className="mt-0.5"
          />
          <span className="space-y-0.5">
            <span className="block text-sm font-medium">{item.label}</span>
            <span className="block text-xs text-muted-foreground">{item.description}</span>
          </span>
        </label>
      ))}
    </div>
  )

  return (
    <section className="space-y-5 rounded-xl border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold">{target.name}</h2>
          <p className="text-xs text-muted-foreground">
            {targetType === 'department' ? 'Department rule' : 'Designation rule'}
          </p>
        </div>
        <Badge variant="secondary">
          {draft.length} {draft.length === 1 ? 'permission' : 'permissions'}
        </Badge>
      </div>

      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Could not save permissions</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <div className="space-y-2">
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          Visible tabs
        </p>
        {renderItems(tabItems)}
      </div>

      {actionItems.length > 0 ? (
        <div className="space-y-2">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Actions
          </p>
          {renderItems(actionItems)}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-3 border-t pt-4">
        <Button
          type="button"
          disabled={!dirty || saving}
          onClick={() => void handleSave()}
        >
          <Save />
          {saving ? 'Saving...' : 'Save permissions'}
        </Button>
        {saved && !dirty ? (
          <span className="text-xs text-muted-foreground">Saved.</span>
        ) : null}
        {dirty ? (
          <span className="text-xs text-muted-foreground">Unsaved changes</span>
        ) : null}
      </div>
    </section>
  )
}

export function PermissionsPage() {
  const [settings, setSettings] = useState<PermissionSettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reloadToken, setReloadToken] = useState(0)
  const [mode, setMode] = useState<PermissionTargetType>('department')
  const [selectedId, setSelectedId] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    let cancelled = false

    getPermissionSettings(controller.signal)
      .then((result) => {
        if (!cancelled) {
          setSettings(result.data)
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

  const targets =
    mode === 'department' ? (settings?.departments ?? []) : (settings?.designations ?? [])
  const selectedTarget = targets.find((target) => target.id === selectedId) ?? targets[0] ?? null

  const handleSaved = (
    targetType: PermissionTargetType,
    targetId: string,
    permissions: PermissionKey[],
  ) => {
    setSettings((current) => {
      if (!current) return current
      if (targetType === 'department') {
        return {
          ...current,
          departments: current.departments.map((target) =>
            target.id === targetId ? { ...target, permissions } : target,
          ),
        }
      }
      return {
        ...current,
        designations: current.designations.map((target) =>
          target.id === targetId ? { ...target, permissions } : target,
        ),
      }
    })
  }

  const modeLabel =
    mode === 'department' ? 'departments' : 'designations'

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <div className="space-y-1">
        <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
          Access Control
        </p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Permissions</h1>
        <p className="text-sm text-muted-foreground">
          Define which tabs and actions are visible to each department and designation.
          Effective access is the union of a user&apos;s department rule and designation rule.
        </p>
      </div>

      {loadError ? (
        <Alert variant="destructive">
          <AlertTitle>Could not load permissions</AlertTitle>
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
        aria-label="Permission rule target"
        className="inline-flex flex-wrap gap-1.5 rounded-xl border bg-card p-1.5"
      >
        {(['department', 'designation'] as const).map((type) => {
          const selected = mode === type
          return (
            <button
              key={type}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => {
                setMode(type)
                setSelectedId('')
              }}
              className={cn(
                'rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
                selected
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
            >
              {type === 'department' ? 'By department' : 'By designation'}
            </button>
          )
        })}
      </div>

      {loading && !settings ? (
        <div className="grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
          <Skeleton className="h-64 w-full rounded-xl" />
          <Skeleton className="h-96 w-full rounded-xl" />
        </div>
      ) : settings ? (
        targets.length > 0 ? (
          <div className="grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
            <aside className="space-y-2 rounded-xl border bg-card p-3">
              <p className="px-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                {mode === 'department' ? 'Departments' : 'Designations'}
              </p>
              <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-1">
                {targets.map((target) => {
                  const selected = selectedTarget?.id === target.id
                  return (
                    <button
                      key={target.id}
                      type="button"
                      onClick={() => setSelectedId(target.id)}
                      className={cn(
                        'flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors',
                        selected
                          ? 'bg-primary text-primary-foreground'
                          : 'hover:bg-muted',
                      )}
                    >
                      <span className="truncate font-medium">{target.name}</span>
                      <span
                        className={cn(
                          'shrink-0 rounded-full px-1.5 text-xs',
                          selected
                            ? 'bg-primary-foreground/20 text-primary-foreground'
                            : 'bg-muted-foreground/15 text-muted-foreground',
                        )}
                      >
                        {target.permissions.length}
                      </span>
                    </button>
                  )
                })}
              </div>
            </aside>

            {selectedTarget ? (
              <PermissionTargetEditor
                key={`${mode}:${selectedTarget.id}`}
                target={selectedTarget}
                targetType={mode}
                catalog={settings.catalog}
                onSaved={handleSaved}
              />
            ) : null}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
            <p>No {modeLabel} yet.</p>
            <Button asChild variant="outline" size="sm" className="mt-3">
              <Link to={mode === 'department' ? '/access/departments' : '/access/designations'}>
                Create {mode === 'department' ? 'departments' : 'designations'}
              </Link>
            </Button>
          </div>
        )
      ) : null}
    </div>
  )
}
