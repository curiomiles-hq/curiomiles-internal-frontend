import {
  ArrowDown,
  ArrowUp,
  BedDouble,
  BusFront,
  Flag,
  GripVertical,
  Plus,
  StickyNote,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react'
import { useState } from 'react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import {
  PRODUCT_MEAL_OPTIONS,
  PRODUCT_MEAL_TYPES,
  PRODUCT_TRANSFER_MODE_OPTIONS,
  type ProductItineraryActivityItem,
  type ProductItineraryItem,
  type ProductItineraryMealsItem,
  type ProductItineraryNoteItem,
  type ProductItineraryStayItem,
  type ProductItineraryTierContent,
  type ProductItineraryTransferItem,
  type ProductMealType,
  type ProductPackageTier,
} from '@/pages/products/product-data'
import { ActivityMultiPickerDialog } from './itinerary-activity-dialog'
import { NoteDialog } from './itinerary-meals-note-dialogs'
import { StayManagerDialog, StayPickerDialog } from './itinerary-stay-dialogs'
import { TransferDialog } from './itinerary-transfer-dialog'

interface ItineraryTierContentEditorProps {
  tier: ProductPackageTier
  tiers: ProductPackageTier[]
  content: ProductItineraryTierContent
  onChange: (next: ProductItineraryTierContent) => void
  tierLabels: Record<ProductPackageTier, string>
  onCopyDayFrom: (sourceTier: ProductPackageTier) => void
  onCopyAllDaysFrom: (sourceTier: ProductPackageTier) => void
  disabled?: boolean
}

function formatActivityDuration(minutes: number): string {
  if (!minutes) return ''
  const hours = Math.floor(minutes / 60)
  const remaining = minutes % 60
  if (hours > 0 && remaining > 0) return `${hours} h ${remaining} min`
  if (hours > 0) return `${hours} h`
  return `${remaining} min`
}

function transferModeLabel(mode: ProductItineraryTransferItem['mode']): string {
  return PRODUCT_TRANSFER_MODE_OPTIONS.find((option) => option.value === mode)?.label ?? mode
}

export function ItineraryTierContentEditor({
  tier,
  tiers,
  content,
  onChange,
  tierLabels,
  onCopyDayFrom,
  onCopyAllDaysFrom,
  disabled = false,
}: ItineraryTierContentEditorProps) {
  const [staysManagerOpen, setStaysManagerOpen] = useState(false)
  const [stayPickerOpen, setStayPickerOpen] = useState(false)
  const [stayChangeIndex, setStayChangeIndex] = useState<number | null>(null)
  const [transferOpen, setTransferOpen] = useState(false)
  const [transferEditIndex, setTransferEditIndex] = useState<number | null>(null)
  const [activityOpen, setActivityOpen] = useState(false)
  const [activityMode, setActivityMode] = useState<'add' | 'change'>('add')
  const [activityEditIndex, setActivityEditIndex] = useState<number | null>(null)
  const [noteOpen, setNoteOpen] = useState(false)
  const [noteEditIndex, setNoteEditIndex] = useState<number | null>(null)
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null)

  const items = content.items
  const stayItems = items.filter(
    (item): item is ProductItineraryStayItem => item.type === 'stay',
  )
  const hasMealsItem = items.some((item) => item.type === 'meals')
  const otherTiers = tiers.filter((item) => item !== tier)

  const setItems = (nextItems: ProductItineraryItem[]) => {
    onChange({ items: nextItems })
  }

  const appendItem = (item: ProductItineraryItem) => {
    setItems([...items, item])
  }

  const appendItems = (newItems: ProductItineraryItem[]) => {
    setItems([...items, ...newItems])
  }

  const replaceItem = (index: number, item: ProductItineraryItem) => {
    setItems(items.map((current, itemIndex) => (itemIndex === index ? item : current)))
  }

  const removeItem = (index: number) => {
    setItems(items.filter((_, itemIndex) => itemIndex !== index))
  }

  const moveItem = (from: number, to: number) => {
    if (to < 0 || to >= items.length || from === to) return
    const next = [...items]
    const [moved] = next.splice(from, 1)
    if (!moved) return
    next.splice(to, 0, moved)
    setItems(next)
  }

  const itemLabel = (item: ProductItineraryItem, index: number): string => {
    switch (item.type) {
      case 'stay':
        return item.name
      case 'transfer':
        return `${item.startName} to ${item.endName}`
      case 'activity':
        return item.name
      case 'note':
        return `note ${index + 1}`
      case 'meals':
        return 'meals'
    }
  }

  const toggleMeal = (index: number, meal: ProductMealType) => {
    const item = items[index]
    if (!item || item.type !== 'meals') return
    const nextMeals = item.meals.includes(meal)
      ? item.meals.filter((entry) => entry !== meal)
      : [...item.meals, meal]
    const sorted = PRODUCT_MEAL_TYPES.filter((entry) => nextMeals.includes(entry))
    replaceItem(index, { ...item, meals: sorted } satisfies ProductItineraryMealsItem)
  }

  const handleManagerStaysChange = (nextStays: ProductItineraryStayItem[]) => {
    const nextIds = new Set(nextStays.map((stay) => stay.stayId))
    const nextItems = items.filter(
      (item) => item.type !== 'stay' || nextIds.has(item.stayId),
    )
    for (const stay of nextStays) {
      if (!nextItems.some((item) => item.type === 'stay' && item.stayId === stay.stayId)) {
        nextItems.push(stay)
      }
    }
    setItems(nextItems)
  }

  const renderItemBody = (item: ProductItineraryItem, index: number) => {
    switch (item.type) {
      case 'stay':
        return (
          <>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="secondary">Stay</Badge>
              <Badge variant="outline" className="font-normal text-muted-foreground">
                from Stays
              </Badge>
            </div>
            <div className="max-w-md rounded-lg bg-muted/60 px-3 py-2.5">
              <p className="text-sm font-medium">{item.name}</p>
              <p className="text-xs text-muted-foreground">
                {[
                  item.starRating ? `${item.starRating}★` : '',
                  item.typeName,
                  [item.destination, item.location].filter(Boolean).join(', '),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </div>
          </>
        )
      case 'transfer':
        return (
          <>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="secondary">Transfer</Badge>
              <Badge variant="outline" className="font-normal text-muted-foreground">
                made on this trip
              </Badge>
            </div>
            <p className="text-sm font-medium">
              {item.startName} → {item.endName} · {transferModeLabel(item.mode)}
            </p>
            <p className="text-xs text-muted-foreground">
              {item.startDestinationName} → {item.endDestinationName}
            </p>
          </>
        )
      case 'activity': {
        const duration = formatActivityDuration(item.durationMinutes)
        return (
          <>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="secondary">Activity</Badge>
              <Badge variant="outline" className="font-normal text-muted-foreground">
                from Activities
              </Badge>
              {item.leisure ? <Badge variant="outline">Leisure</Badge> : null}
            </div>
            <div className="max-w-md rounded-lg bg-muted/60 px-3 py-2.5">
              <p className="text-sm font-medium">
                {item.name}
                {duration ? ` · ${duration}` : ''}
              </p>
              <p className="text-xs text-muted-foreground">
                {[item.destination, item.categoryName].filter(Boolean).join(' · ')}
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                role="switch"
                aria-checked={item.leisure}
                aria-label={`Leisure activity for ${item.name}`}
                disabled={disabled}
                onClick={() =>
                  replaceItem(index, { ...item, leisure: !item.leisure })
                }
                className={cn(
                  'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50',
                  item.leisure ? 'bg-primary' : 'bg-muted',
                )}
              >
                <span
                  className={cn(
                    'inline-block size-3.5 rounded-full bg-background shadow-sm transition-transform',
                    item.leisure ? 'translate-x-4' : 'translate-x-0.5',
                  )}
                />
              </button>
              <div className="space-y-0.5">
                <p className="text-xs font-medium">Leisure activity</p>
                <p className="text-xs text-muted-foreground">
                  Customer does this activity on their own
                </p>
              </div>
            </div>
          </>
        )
      }
      case 'note':
        return (
          <>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="secondary">Note</Badge>
              <Badge variant="outline" className="font-normal text-muted-foreground">
                typed here
              </Badge>
            </div>
            <p className="text-sm break-words whitespace-pre-wrap">{item.note}</p>
          </>
        )
      case 'meals':
        return (
          <>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="secondary">Meals</Badge>
              <Badge variant="outline" className="font-normal text-muted-foreground">
                typed here
              </Badge>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              {PRODUCT_MEAL_OPTIONS.map((meal) => (
                <label
                  key={meal.value}
                  className="flex cursor-pointer items-center gap-1.5 text-sm"
                >
                  <input
                    type="checkbox"
                    checked={item.meals.includes(meal.value)}
                    onChange={() => toggleMeal(index, meal.value)}
                    disabled={disabled}
                    aria-label={`Meals ${meal.label}`}
                    className="size-4 accent-primary"
                  />
                  {meal.label}
                </label>
              ))}
            </div>
          </>
        )
    }
  }

  const itemIcon = (item: ProductItineraryItem) => {
    switch (item.type) {
      case 'stay':
        return <BedDouble className="size-4 shrink-0 text-muted-foreground" />
      case 'transfer':
        return <BusFront className="size-4 shrink-0 text-muted-foreground" />
      case 'activity':
        return <Flag className="size-4 shrink-0 text-muted-foreground" />
      case 'note':
        return <StickyNote className="size-4 shrink-0 text-muted-foreground" />
      case 'meals':
        return <UtensilsCrossed className="size-4 shrink-0 text-muted-foreground" />
    }
  }

  const actionButton = (item: ProductItineraryItem, index: number) => {
    const label = itemLabel(item, index)
    if (item.type === 'stay') {
      return (
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled}
          aria-label={`Change ${label}`}
          onClick={() => {
            setStayChangeIndex(index)
            setStayPickerOpen(true)
          }}
        >
          Change
        </Button>
      )
    }
    if (item.type === 'transfer') {
      return (
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled}
          aria-label={`Edit ${label}`}
          onClick={() => {
            setTransferEditIndex(index)
            setTransferOpen(true)
          }}
        >
          Edit
        </Button>
      )
    }
    if (item.type === 'activity') {
      return (
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled}
          aria-label={`Change ${label}`}
          onClick={() => {
            setActivityMode('change')
            setActivityEditIndex(index)
            setActivityOpen(true)
          }}
        >
          Change
        </Button>
      )
    }
    if (item.type === 'note') {
      return (
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled}
          aria-label={`Change ${label}`}
          onClick={() => {
            setNoteEditIndex(index)
            setNoteOpen(true)
          }}
        >
          Change
        </Button>
      )
    }
    return null
  }

  const activityEditItem =
    activityEditIndex !== null && items[activityEditIndex]?.type === 'activity'
      ? (items[activityEditIndex] as ProductItineraryActivityItem)
      : null
  const noteEditItem =
    noteEditIndex !== null && items[noteEditIndex]?.type === 'note'
      ? (items[noteEditIndex] as ProductItineraryNoteItem)
      : null
  const transferEditItem =
    transferEditIndex !== null && items[transferEditIndex]?.type === 'transfer'
      ? (items[transferEditIndex] as ProductItineraryTransferItem)
      : null

  return (
    <div className="space-y-3">
      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
          No items yet for {tierLabels[tier]}. Use + Stay, + Transfer, + Activity, or +
          Meals to plan this day.
        </div>
      ) : (
        <ol className="space-y-2.5">
          {items.map((item, index) => {
            const label = itemLabel(item, index)
            return (
              <li
                key={index}
                draggable={!disabled}
                onDragStart={(event) => {
                  setDraggedIndex(index)
                  event.dataTransfer.effectAllowed = 'move'
                  event.dataTransfer.setData('text/plain', String(index))
                }}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault()
                  if (draggedIndex !== null) {
                    moveItem(draggedIndex, index)
                  }
                  setDraggedIndex(null)
                }}
                onDragEnd={() => setDraggedIndex(null)}
                className={cn(
                  'rounded-xl border bg-background p-3 transition-colors',
                  draggedIndex === index && 'opacity-60',
                )}
              >
                <div className="flex items-start gap-2.5">
                  <GripVertical
                    className="mt-0.5 size-4 shrink-0 cursor-grab text-muted-foreground"
                    aria-hidden="true"
                  />
                  <span className="mt-0.5">{itemIcon(item)}</span>
                  <div className="min-w-0 flex-1 space-y-2">
                    {renderItemBody(item, index)}
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    {actionButton(item, index)}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      disabled={disabled || index === 0}
                      onClick={() => moveItem(index, index - 1)}
                      aria-label={`Move ${label} up`}
                    >
                      <ArrowUp />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      disabled={disabled || index === items.length - 1}
                      onClick={() => moveItem(index, index + 1)}
                      aria-label={`Move ${label} down`}
                    >
                      <ArrowDown />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      disabled={disabled}
                      onClick={() => removeItem(index)}
                      aria-label={`Remove ${label}`}
                    >
                      <Trash2 className="text-destructive" />
                    </Button>
                  </div>
                </div>
              </li>
            )
          })}
        </ol>
      )}

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={disabled}
            aria-label="Add Stay"
            onClick={() => setStaysManagerOpen(true)}
          >
            <Plus />
            Stay
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={disabled}
            aria-label="Add Transfer"
            onClick={() => {
              setTransferEditIndex(null)
              setTransferOpen(true)
            }}
          >
            <Plus />
            Transfer
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={disabled}
            aria-label="Add Activity"
            onClick={() => {
              setActivityMode('add')
              setActivityEditIndex(null)
              setActivityOpen(true)
            }}
          >
            <Plus />
            Activity
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={disabled || hasMealsItem}
            aria-label="Add Meals"
            onClick={() => appendItem({ type: 'meals', meals: [] })}
          >
            <Plus />
            Meals
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={disabled}
            aria-label="Add Note"
            onClick={() => {
              setNoteEditIndex(null)
              setNoteOpen(true)
            }}
          >
            <Plus />
            Note
          </Button>
        </div>
        {otherTiers.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            {otherTiers.map((sourceTier) => (
              <Button
                key={`day-${sourceTier}`}
                type="button"
                variant="outline"
                size="sm"
                disabled={disabled}
                onClick={() => onCopyDayFrom(sourceTier)}
              >
                Copy day from {tierLabels[sourceTier]}
              </Button>
            ))}
            {otherTiers.map((sourceTier) => (
              <Button
                key={`all-${sourceTier}`}
                type="button"
                variant="outline"
                size="sm"
                disabled={disabled}
                onClick={() => onCopyAllDaysFrom(sourceTier)}
              >
                Copy all days from {tierLabels[sourceTier]}
              </Button>
            ))}
          </div>
        ) : null}
      </div>

      <StayManagerDialog
        open={staysManagerOpen}
        onOpenChange={setStaysManagerOpen}
        stays={stayItems}
        onChange={handleManagerStaysChange}
      />
      <StayPickerDialog
        open={stayPickerOpen}
        onOpenChange={(open) => {
          setStayPickerOpen(open)
          if (!open) setStayChangeIndex(null)
        }}
        selectedIds={stayItems.map((stay) => stay.stayId)}
        onSelect={(stay) => {
          if (stayChangeIndex !== null) {
            replaceItem(stayChangeIndex, stay)
          } else {
            appendItem(stay)
          }
        }}
      />
      <TransferDialog
        open={transferOpen}
        onOpenChange={(open) => {
          setTransferOpen(open)
          if (!open) setTransferEditIndex(null)
        }}
        initial={transferEditItem}
        onSave={(transfer) => {
          if (transferEditIndex !== null) {
            replaceItem(transferEditIndex, transfer)
          } else {
            appendItem(transfer)
          }
        }}
      />
      <ActivityMultiPickerDialog
        open={activityOpen}
        onOpenChange={(open) => {
          setActivityOpen(open)
          if (!open) setActivityEditIndex(null)
        }}
        selectedIds={items.flatMap((item) =>
          item.type === 'activity' ? [item.activityId] : [],
        )}
        mode={activityMode}
        currentActivity={activityEditItem}
        onAdd={(activities) =>
          appendItems(
            activities.map((activity) => ({ ...activity, type: 'activity' as const })),
          )
        }
        onChangeActivity={(activity) => {
          if (activityEditIndex !== null) {
            replaceItem(activityEditIndex, activity)
          }
        }}
      />
      <NoteDialog
        open={noteOpen}
        onOpenChange={(open) => {
          setNoteOpen(open)
          if (!open) setNoteEditIndex(null)
        }}
        initialNote={noteEditItem?.note}
        onSave={(note) => {
          if (noteEditIndex !== null) {
            replaceItem(noteEditIndex, { type: 'note', note })
          } else {
            appendItem({ type: 'note', note })
          }
        }}
      />
    </div>
  )
}
