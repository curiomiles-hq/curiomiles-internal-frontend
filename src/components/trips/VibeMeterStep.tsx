import { Clock3, Flame, Sparkles, UsersRound } from 'lucide-react'

import type { TripFomoBadges, TripVibeMeter } from '../../api/types'
import { Badge } from '../ui/Badge'
import { Field } from '../ui/Field'
import { StarRating } from './StarRating'

interface VibeMeterStepProps {
  vibeMeter: TripVibeMeter
  errors: Record<string, string>
  onChange: (patch: Partial<TripVibeMeter>) => void
}

export function VibeMeterStep({ vibeMeter, errors, onChange }: VibeMeterStepProps) {
  const updateFomo = (patch: Partial<TripFomoBadges>) => {
    onChange({ fomo: { ...vibeMeter.fomo, ...patch } })
  }

  return (
    <div className="trip-step-stack">
      <section className="trip-vibe-card">
        <div className="trip-vibe-head">
          <span className="trip-vibe-icon">
            <Sparkles size={19} />
          </span>
          <div>
            <h3>Is this trip for me?</h3>
            <p>Give travellers a quick feel for who this trip is designed for.</p>
          </div>
        </div>
        <Field label="Vibe description" htmlFor="trip-vibe-description">
          <textarea
            id="trip-vibe-description"
            className="textarea"
            rows={4}
            value={vibeMeter.description}
            onChange={(event) => onChange({ description: event.target.value })}
            placeholder="This trip is for travellers who love art, food, and slow city days…"
          />
        </Field>
        <div className="trip-vibe-rating">
          <div>
            <strong>Trip vibe rating</strong>
            <p>Star rating shown on the trip page.</p>
          </div>
          <div className="trip-vibe-rating-control">
            <StarRating
              value={vibeMeter.rating}
              onChange={(rating) => onChange({ rating })}
              size={24}
              label="Trip vibe rating"
            />
            <span>{vibeMeter.rating ? `${vibeMeter.rating} / 5` : 'Not rated'}</span>
          </div>
          {errors.vibeRating ? <p className="field-error">{errors.vibeRating}</p> : null}
        </div>
      </section>

      <section className="trip-fomo-card">
        <div className="trip-vibe-head">
          <span className="trip-vibe-icon">
            <Flame size={19} />
          </span>
          <div>
            <h3>FOMO badges</h3>
            <p>Optional urgency cues shown on the public trip page.</p>
          </div>
        </div>

        <div className="trip-fomo-form">
          <label className="trip-check-row">
            <input
              type="checkbox"
              checked={vibeMeter.fomo.womenTravellersInterested}
              onChange={(event) =>
                updateFomo({ womenTravellersInterested: event.target.checked })
              }
            />
            <span>
              <strong>Women travellers shown interest</strong>
              <small>Show a women-traveller interest badge.</small>
            </span>
          </label>

          <Field label="Seats left" htmlFor="trip-fomo-seats">
            <input
              id="trip-fomo-seats"
              className="input"
              type="number"
              min={0}
              value={vibeMeter.fomo.seatsLeft ?? ''}
              onChange={(event) =>
                updateFomo({
                  seatsLeft: event.target.value === '' ? null : Number(event.target.value),
                })
              }
              placeholder="e.g. 10"
            />
          </Field>

          <Field label="People interested" htmlFor="trip-fomo-interested">
            <input
              id="trip-fomo-interested"
              className="input"
              type="number"
              min={0}
              value={vibeMeter.fomo.peopleInterested ?? ''}
              onChange={(event) =>
                updateFomo({
                  peopleInterested:
                    event.target.value === '' ? null : Number(event.target.value),
                })
              }
              placeholder="e.g. 24"
            />
          </Field>

          <label className="trip-check-row">
            <input
              type="checkbox"
              checked={vibeMeter.fomo.almostBooked}
              onChange={(event) => updateFomo({ almostBooked: event.target.checked })}
            />
            <span>
              <strong>Almost booked</strong>
              <small>Show an almost-booked urgency badge.</small>
            </span>
          </label>
        </div>

        <div className="trip-fomo-preview">
          <span className="trip-fomo-preview-label">Badge preview</span>
          <div className="trip-fomo-badges">
            {vibeMeter.fomo.womenTravellersInterested ? (
              <Badge tone="info">
                <UsersRound size={11} /> Women travellers shown interest
              </Badge>
            ) : null}
            {vibeMeter.fomo.seatsLeft !== null ? (
              <Badge tone="warning">
                <Clock3 size={11} /> {vibeMeter.fomo.seatsLeft} seats left
              </Badge>
            ) : null}
            {vibeMeter.fomo.peopleInterested !== null ? (
              <Badge tone="accent">
                <UsersRound size={11} /> {vibeMeter.fomo.peopleInterested} people interested
              </Badge>
            ) : null}
            {vibeMeter.fomo.almostBooked ? (
              <Badge tone="danger">
                <Flame size={11} /> Almost Booked
              </Badge>
            ) : null}
            {!vibeMeter.fomo.womenTravellersInterested &&
            vibeMeter.fomo.seatsLeft === null &&
            vibeMeter.fomo.peopleInterested === null &&
            !vibeMeter.fomo.almostBooked ? (
              <span className="muted">No FOMO badges enabled.</span>
            ) : null}
          </div>
        </div>
      </section>
    </div>
  )
}
