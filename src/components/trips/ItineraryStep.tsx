import { useQuery } from '@tanstack/react-query'
import {
  ArrowDown,
  ArrowRightLeft,
  ArrowUp,
  BedDouble,
  Bus,
  CalendarDays,
  Moon,
  Plane,
  Plus,
  Sun,
  Ticket,
  Trash2,
  Utensils,
} from 'lucide-react'
import { useState } from 'react'

import { listServiceInventory } from '../../api/endpoints'
import type {
  ServiceInventory,
  TripDayComponent,
  TripDayComponentType,
  TripDestination,
  TripItineraryDay,
  TripItineraryMode,
  TripMeal,
  TripTransferMode,
} from '../../api/types'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { Field } from '../ui/Field'
import {
  TRIP_DAY_COMPONENT_LABELS,
  TRIP_ITINERARY_MODE_OPTIONS,
  TRIP_MEAL_LABELS,
  TRIP_TRANSFER_MODE_LABELS,
  tripComponentSummary,
} from '../../utils/trips'

interface ItineraryStepProps {
  mode: TripItineraryMode
  durationDays: number
  days: TripItineraryDay[]
  destinations: TripDestination[]
  errors: Record<string, string>
  onModeChange: (mode: TripItineraryMode) => void
  onDurationChange: (days: number) => void
  onDayChange: (id: string, patch: Partial<TripItineraryDay>) => void
}

const COMPONENT_OPTIONS: Array<{
  type: TripDayComponentType
  label: string
  icon: typeof BedDouble
}> = [
  { type: 'stay', label: 'Stay', icon: BedDouble },
  { type: 'transfer', label: 'Transfer', icon: Bus },
  { type: 'activity', label: 'Activity', icon: Ticket },
  { type: 'meal', label: 'Meal', icon: Utensils },
]

const COMPONENT_ICONS: Record<TripDayComponentType, typeof BedDouble> = {
  stay: BedDouble,
  transfer: ArrowRightLeft,
  activity: Ticket,
  meal: Utensils,
}

const TRANSFER_MODES: TripTransferMode[] = ['roadways', 'waterways', 'airways']
const MEALS: TripMeal[] = ['breakfast', 'lunch', 'dinner']

export function ItineraryStep({
  mode,
  durationDays,
  days,
  destinations,
  errors,
  onModeChange,
  onDurationChange,
  onDayChange,
}: ItineraryStepProps) {
  const staysQuery = useQuery({
    queryKey: ['service-inventory', 'itinerary-options', 'stay'],
    queryFn: () => listServiceInventory({ type: 'stay', status: 'active', limit: 100 }),
  })
  const activitiesQuery = useQuery({
    queryKey: ['service-inventory', 'itinerary-options', 'activity'],
    queryFn: () => listServiceInventory({ type: 'activity', status: 'active', limit: 100 }),
  })

  return (
    <div className="trip-step-stack">
      <div className="trip-itinerary-mode">
        <div>
          <h3>How does this itinerary start and end?</h3>
          <p className="trip-step-copy">
            Choose the day structure. The day list can be edited after it is generated.
          </p>
        </div>
        <div className="trip-mode-grid">
          {TRIP_ITINERARY_MODE_OPTIONS.map((option) => (
            <label
              className={`trip-mode-card${mode === option.value ? ' is-selected' : ''}`}
              key={option.value}
            >
              <input
                type="radio"
                name="itinerary-mode"
                value={option.value}
                checked={mode === option.value}
                onChange={() => onModeChange(option.value)}
              />
              <span className="trip-mode-icon">
                {option.value === 'starts_on_day_1' ? (
                  <Sun size={18} />
                ) : option.value === 'starts_with_overnight_journey' ? (
                  <Moon size={18} />
                ) : (
                  <Plane size={18} />
                )}
              </span>
              <strong>{option.label}</strong>
              <span className="trip-mode-description">{option.description}</span>
              <Badge tone={mode === option.value ? 'accent' : 'neutral'}>
                {option.sequence}
              </Badge>
            </label>
          ))}
        </div>
      </div>

      <div className="trip-duration-row">
        <Field
          label="Regular itinerary days"
          htmlFor="trip-duration-days"
          hint="Journey days are added automatically for overnight-start or overnight-end itineraries."
        >
          <input
            id="trip-duration-days"
            className="input trip-duration-input"
            type="number"
            min={1}
            max={30}
            value={durationDays}
            onChange={(event) => {
              const next = Number(event.target.value)
              onDurationChange(Number.isFinite(next) ? Math.min(30, Math.max(1, next)) : 1)
            }}
          />
        </Field>
        <div className="trip-itinerary-summary">
          <CalendarDays size={16} />
          <span>
            <strong>{days.length}</strong> itinerary {days.length === 1 ? 'day' : 'days'} in total
          </span>
        </div>
      </div>

      {errors.itinerary ? <div className="form-alert">{errors.itinerary}</div> : null}

      <div className="trip-day-list">
        {days.map((day, index) => {
          const isJourneyDay = day.kind !== 'day'
          return (
            <article className={`trip-day-card${isJourneyDay ? ' is-journey-day' : ''}`} key={day.id}>
              <div className="trip-day-head">
                <span className="trip-day-index">{String(index + 1).padStart(2, '0')}</span>
                <div>
                  <Badge tone={isJourneyDay ? 'warning' : 'info'}>{day.label}</Badge>
                  <h4>
                    {isJourneyDay
                      ? 'Overnight journey day'
                      : `Day ${day.dayNumber ?? index + 1}`}
                  </h4>
                </div>
                {isJourneyDay ? (
                  <span className="trip-journey-label">
                    <Moon size={13} /> Journey
                  </span>
                ) : null}
              </div>

              <div className="form-grid two-columns">
                <Field label="Day title" htmlFor={`trip-day-title-${day.id}`}>
                  <input
                    id={`trip-day-title-${day.id}`}
                    className="input"
                    placeholder="e.g. Arrive in Paris"
                    value={day.title}
                    onChange={(event) => onDayChange(day.id, { title: event.target.value })}
                  />
                </Field>
                <Field
                  label={isJourneyDay ? 'Overnight journey notes' : 'Overnight In'}
                  htmlFor={`trip-day-overnight-${day.id}`}
                >
                  <input
                    id={`trip-day-overnight-${day.id}`}
                    className="input"
                    placeholder={isJourneyDay ? 'e.g. Overnight train / flight' : 'e.g. Paris'}
                    value={day.overnightIn}
                    onChange={(event) =>
                      onDayChange(day.id, { overnightIn: event.target.value })
                    }
                  />
                </Field>
              </div>

              <Field label="Description" htmlFor={`trip-day-description-${day.id}`}>
                <textarea
                  id={`trip-day-description-${day.id}`}
                  className="textarea"
                  rows={3}
                  placeholder="Describe the pace, experiences, and handover for this day."
                  value={day.description}
                  onChange={(event) =>
                    onDayChange(day.id, { description: event.target.value })
                  }
                />
              </Field>

              <DayComponentsEditor
                day={day}
                destinations={destinations}
                stays={staysQuery.data?.data ?? []}
                activities={activitiesQuery.data?.data ?? []}
                staysLoading={staysQuery.isLoading}
                activitiesLoading={activitiesQuery.isLoading}
                onChange={(components) => onDayChange(day.id, { components })}
              />
            </article>
          )
        })}
      </div>
    </div>
  )
}

function DayComponentsEditor({
  day,
  destinations,
  stays,
  activities,
  staysLoading,
  activitiesLoading,
  onChange,
}: {
  day: TripItineraryDay
  destinations: TripDestination[]
  stays: ServiceInventory[]
  activities: ServiceInventory[]
  staysLoading: boolean
  activitiesLoading: boolean
  onChange: (components: TripDayComponent[]) => void
}) {
  const [addingType, setAddingType] = useState<TripDayComponentType | null>(null)

  const addComponent = (component: TripDayComponent) => {
    onChange([...day.components, component])
  }

  const moveComponent = (index: number, offset: -1 | 1) => {
    const target = index + offset
    if (target < 0 || target >= day.components.length) {
      return
    }
    const next = [...day.components]
    const [component] = next.splice(index, 1)
    next.splice(target, 0, component)
    onChange(next)
  }

  const makeFirst = (index: number) => {
    if (index === 0) {
      return
    }
    const next = [...day.components]
    const [component] = next.splice(index, 1)
    next.unshift(component)
    onChange(next)
  }

  const removeComponent = (id: string) => {
    onChange(day.components.filter((component) => component.id !== id))
  }

  return (
    <div className="trip-day-components">
      <div className="trip-day-components-head">
        <span className="trip-day-components-label">Day components</span>
        <Badge tone="neutral">{day.components.length}</Badge>
      </div>

      {day.components.length ? (
        <ol className="trip-day-component-list">
          {day.components.map((component, index) => (
            <DayComponentRow
              key={component.id}
              component={component}
              index={index}
              total={day.components.length}
              destinations={destinations}
              onMoveUp={() => moveComponent(index, -1)}
              onMoveDown={() => moveComponent(index, 1)}
              onMakeFirst={() => makeFirst(index)}
              onRemove={() => removeComponent(component.id)}
            />
          ))}
        </ol>
      ) : (
        <span className="service-empty-note">
          No components yet. Add a stay, transfer, activity, or meal and arrange their order.
        </span>
      )}

      <div className="trip-component-add-row">
        {COMPONENT_OPTIONS.map((option) => {
          const Icon = option.icon
          return (
            <Button
              key={option.type}
              size="sm"
              variant={addingType === option.type ? 'primary' : 'secondary'}
              icon={<Icon size={13} />}
              onClick={() => setAddingType(addingType === option.type ? null : option.type)}
            >
              Add {option.label.toLowerCase()}
            </Button>
          )
        })}
      </div>

      {addingType === 'stay' ? (
        <AddStayForm
          idPrefix={day.id}
          stays={stays}
          loading={staysLoading}
          onAdd={addComponent}
        />
      ) : null}
      {addingType === 'transfer' ? (
        <AddTransferForm idPrefix={day.id} destinations={destinations} onAdd={addComponent} />
      ) : null}
      {addingType === 'activity' ? (
        <AddActivityForm
          idPrefix={day.id}
          activities={activities}
          loading={activitiesLoading}
          onAdd={addComponent}
        />
      ) : null}
      {addingType === 'meal' ? <AddMealForm idPrefix={day.id} onAdd={addComponent} /> : null}
    </div>
  )
}

function DayComponentRow({
  component,
  index,
  total,
  destinations,
  onMoveUp,
  onMoveDown,
  onMakeFirst,
  onRemove,
}: {
  component: TripDayComponent
  index: number
  total: number
  destinations: TripDestination[]
  onMoveUp: () => void
  onMoveDown: () => void
  onMakeFirst: () => void
  onRemove: () => void
}) {
  const Icon = COMPONENT_ICONS[component.type]
  return (
    <li className="trip-day-component">
      <span className="trip-day-component-order">{index + 1}</span>
      <span className="trip-day-component-icon">
        <Icon size={14} />
      </span>
      <div className="trip-day-component-copy">
        <strong>{TRIP_DAY_COMPONENT_LABELS[component.type]}</strong>
        <span>{tripComponentSummary(component, destinations)}</span>
      </div>
      <div className="trip-day-component-actions">
        <button
          type="button"
          className="icon-button"
          aria-label="Move component up"
          disabled={index === 0}
          onClick={onMoveUp}
        >
          <ArrowUp size={13} />
        </button>
        <button
          type="button"
          className="trip-component-first-button"
          disabled={index === 0}
          onClick={onMakeFirst}
        >
          First
        </button>
        <button
          type="button"
          className="icon-button"
          aria-label="Move component down"
          disabled={index === total - 1}
          onClick={onMoveDown}
        >
          <ArrowDown size={13} />
        </button>
        <button
          type="button"
          className="icon-button"
          aria-label="Remove component"
          onClick={onRemove}
        >
          <Trash2 size={13} />
        </button>
      </div>
    </li>
  )
}

function AddStayForm({
  idPrefix,
  stays,
  loading,
  onAdd,
}: {
  idPrefix: string
  stays: ServiceInventory[]
  loading: boolean
  onAdd: (component: TripDayComponent) => void
}) {
  const [serviceId, setServiceId] = useState('')
  const [error, setError] = useState('')

  const add = () => {
    const stay = stays.find((item) => item.id === serviceId)
    if (!stay) {
      setError('Choose a stay from Service Inventory.')
      return
    }
    onAdd({ id: crypto.randomUUID(), type: 'stay', serviceId: stay.id, name: stay.name })
    setServiceId('')
    setError('')
  }

  return (
    <div className="trip-component-form">
      <Field label="Stay from inventory" htmlFor={`${idPrefix}-stay`}>
        <select
          id={`${idPrefix}-stay`}
          className="select"
          value={serviceId}
          onChange={(event) => {
            setServiceId(event.target.value)
            setError('')
          }}
        >
          <option value="">
            {loading
              ? 'Loading stays…'
              : stays.length
                ? 'Select a stay'
                : 'No active stays onboarded'}
          </option>
          {stays.map((stay) => (
            <option value={stay.id} key={stay.id}>
              {stay.name} · {stay.supplierName}
            </option>
          ))}
        </select>
      </Field>
      {error ? <p className="field-error">{error}</p> : null}
      <div className="trip-component-form-footer">
        <Button size="sm" variant="primary" icon={<Plus size={13} />} onClick={add}>
          Add stay
        </Button>
        <span className="field-hint">The form stays open so you can add more than one.</span>
      </div>
    </div>
  )
}

function AddActivityForm({
  idPrefix,
  activities,
  loading,
  onAdd,
}: {
  idPrefix: string
  activities: ServiceInventory[]
  loading: boolean
  onAdd: (component: TripDayComponent) => void
}) {
  const [serviceId, setServiceId] = useState('')
  const [error, setError] = useState('')

  const add = () => {
    const activity = activities.find((item) => item.id === serviceId)
    if (!activity) {
      setError('Choose an activity from Service Inventory.')
      return
    }
    onAdd({
      id: crypto.randomUUID(),
      type: 'activity',
      serviceId: activity.id,
      name: activity.name,
    })
    setServiceId('')
    setError('')
  }

  return (
    <div className="trip-component-form">
      <Field label="Activity from inventory" htmlFor={`${idPrefix}-activity`}>
        <select
          id={`${idPrefix}-activity`}
          className="select"
          value={serviceId}
          onChange={(event) => {
            setServiceId(event.target.value)
            setError('')
          }}
        >
          <option value="">
            {loading
              ? 'Loading activities…'
              : activities.length
                ? 'Select an activity'
                : 'No active activities onboarded'}
          </option>
          {activities.map((activity) => (
            <option value={activity.id} key={activity.id}>
              {activity.name} · {activity.supplierName}
            </option>
          ))}
        </select>
      </Field>
      {error ? <p className="field-error">{error}</p> : null}
      <div className="trip-component-form-footer">
        <Button size="sm" variant="primary" icon={<Plus size={13} />} onClick={add}>
          Add activity
        </Button>
        <span className="field-hint">The form stays open so you can add more than one.</span>
      </div>
    </div>
  )
}

function AddTransferForm({
  idPrefix,
  destinations,
  onAdd,
}: {
  idPrefix: string
  destinations: TripDestination[]
  onAdd: (component: TripDayComponent) => void
}) {
  const [fromDestinationId, setFromDestinationId] = useState(destinations[0]?.cityId ?? '')
  const [toDestinationId, setToDestinationId] = useState(destinations[1]?.cityId ?? '')
  const [travelTimeMinutes, setTravelTimeMinutes] = useState('')
  const [mode, setMode] = useState<TripTransferMode>('roadways')
  const [error, setError] = useState('')

  const add = () => {
    const minutes = Number(travelTimeMinutes)
    if (!fromDestinationId || !toDestinationId) {
      setError('Choose both transfer destinations.')
      return
    }
    if (fromDestinationId === toDestinationId) {
      setError('Start and end destinations must be different.')
      return
    }
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 10_080) {
      setError('Travel time must be between 1 and 10,080 minutes.')
      return
    }
    onAdd({
      id: crypto.randomUUID(),
      type: 'transfer',
      fromDestinationId,
      toDestinationId,
      travelTimeMinutes: minutes,
      mode,
    })
    setTravelTimeMinutes('')
    setError('')
  }

  return (
    <div className="trip-component-form">
      {destinations.length < 2 ? (
        <div className="form-alert">
          Add at least two trip destinations in Trip Setup before adding a transfer.
        </div>
      ) : null}
      <div className="form-grid three-columns">
        <Field label="Start destination" htmlFor={`${idPrefix}-transfer-from`}>
          <select
            id={`${idPrefix}-transfer-from`}
            className="select"
            value={fromDestinationId}
            onChange={(event) => {
              setFromDestinationId(event.target.value)
              setError('')
            }}
          >
            <option value="">Select start</option>
            {destinations.map((destination) => (
              <option value={destination.cityId} key={destination.cityId}>
                {destination.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="End destination" htmlFor={`${idPrefix}-transfer-to`}>
          <select
            id={`${idPrefix}-transfer-to`}
            className="select"
            value={toDestinationId}
            onChange={(event) => {
              setToDestinationId(event.target.value)
              setError('')
            }}
          >
            <option value="">Select end</option>
            {destinations.map((destination) => (
              <option value={destination.cityId} key={destination.cityId}>
                {destination.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Travel time (minutes)" htmlFor={`${idPrefix}-transfer-time`}>
          <input
            id={`${idPrefix}-transfer-time`}
            className="input"
            type="number"
            min={1}
            max={10_080}
            value={travelTimeMinutes}
            onChange={(event) => {
              setTravelTimeMinutes(event.target.value)
              setError('')
            }}
            placeholder="e.g. 240"
          />
        </Field>
      </div>
      <Field label="Mode" htmlFor={`${idPrefix}-transfer-mode`}>
        <select
          id={`${idPrefix}-transfer-mode`}
          className="select"
          value={mode}
          onChange={(event) => setMode(event.target.value as TripTransferMode)}
        >
          {TRANSFER_MODES.map((value) => (
            <option value={value} key={value}>
              {TRIP_TRANSFER_MODE_LABELS[value]}
            </option>
          ))}
        </select>
      </Field>
      {error ? <p className="field-error">{error}</p> : null}
      <div className="trip-component-form-footer">
        <Button
          size="sm"
          variant="primary"
          icon={<Plus size={13} />}
          onClick={add}
          disabled={destinations.length < 2}
        >
          Add transfer
        </Button>
        <span className="field-hint">Travel time is stored in minutes and shown as hours.</span>
      </div>
    </div>
  )
}

function AddMealForm({
  idPrefix,
  onAdd,
}: {
  idPrefix: string
  onAdd: (component: TripDayComponent) => void
}) {
  const [meals, setMeals] = useState<TripMeal[]>([])
  const [title, setTitle] = useState('')
  const [error, setError] = useState('')

  const toggleMeal = (meal: TripMeal) => {
    setMeals((current) =>
      current.includes(meal) ? current.filter((value) => value !== meal) : [...current, meal],
    )
    setError('')
  }

  const add = () => {
    if (!meals.length) {
      setError('Tick at least one meal.')
      return
    }
    onAdd({
      id: crypto.randomUUID(),
      type: 'meal',
      meals: MEALS.filter((meal) => meals.includes(meal)),
      title: title.trim(),
    })
    setMeals([])
    setTitle('')
    setError('')
  }

  return (
    <div className="trip-component-form">
      <div className="form-grid two-columns">
        <Field label="Meals">
          <div className="trip-meal-options">
            {MEALS.map((meal) => (
              <label className="trip-check-row" key={meal}>
                <input
                  type="checkbox"
                  checked={meals.includes(meal)}
                  onChange={() => toggleMeal(meal)}
                />
                <span>
                  <strong>{TRIP_MEAL_LABELS[meal]}</strong>
                </span>
              </label>
            ))}
          </div>
        </Field>
        <Field label="Meal note (optional)" htmlFor={`${idPrefix}-meal-title`}>
          <input
            id={`${idPrefix}-meal-title`}
            className="input"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="e.g. Breakfast at the hotel"
          />
        </Field>
      </div>
      {error ? <p className="field-error">{error}</p> : null}
      <div className="trip-component-form-footer">
        <Button size="sm" variant="primary" icon={<Plus size={13} />} onClick={add}>
          Add meals
        </Button>
        <span className="field-hint">
          Tick any or all three meals; they will be saved as one component.
        </span>
      </div>
    </div>
  )
}

