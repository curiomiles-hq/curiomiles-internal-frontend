import {
  BedDouble,
  Bus,
  CalendarDays,
  Moon,
  Plane,
  Sun,
  Ticket,
  Utensils,
} from 'lucide-react'

import type { TripItineraryDay, TripItineraryMode } from '../../api/types'
import { Badge } from '../ui/Badge'
import { Field } from '../ui/Field'
import { TRIP_ITINERARY_MODE_OPTIONS } from '../../utils/trips'

interface ItineraryStepProps {
  mode: TripItineraryMode
  durationDays: number
  days: TripItineraryDay[]
  errors: Record<string, string>
  onModeChange: (mode: TripItineraryMode) => void
  onDurationChange: (days: number) => void
  onDayChange: (id: string, patch: Partial<TripItineraryDay>) => void
}

const COMPONENT_OPTIONS = [
  { key: 'stays', label: 'Stay', icon: BedDouble },
  { key: 'transfers', label: 'Transfer', icon: Bus },
  { key: 'activities', label: 'Activity', icon: Ticket },
  { key: 'meals', label: 'Meals', icon: Utensils },
]

export function ItineraryStep({
  mode,
  durationDays,
  days,
  errors,
  onModeChange,
  onDurationChange,
  onDayChange,
}: ItineraryStepProps) {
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

              <div className="trip-day-components">
                <span className="trip-day-components-label">Day components</span>
                <div className="trip-component-chips">
                  {COMPONENT_OPTIONS.map((component) => {
                    const Icon = component.icon
                    return (
                      <span className="trip-component-chip" key={component.key}>
                        <Icon size={13} />
                        {component.label}
                      </span>
                    )
                  })}
                </div>
                <small>
                  Stay, transfer, activity, and meal definitions will be connected next.
                </small>
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}
