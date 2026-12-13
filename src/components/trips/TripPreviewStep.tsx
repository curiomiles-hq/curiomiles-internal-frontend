import { CalendarDays, Flame, HelpCircle, MapPin, Sparkles, UsersRound } from 'lucide-react'

import type { TripContentBlock } from '../../api/types'
import { Badge } from '../ui/Badge'
import {
  TRIP_DEPARTURE_MODE_LABELS,
  TRIP_LIFECYCLE_LABELS,
  TRIP_OPERATED_BY_LABELS,
  TRIP_TYPE_LABELS,
  TRIP_VISIBILITY_LABELS,
  tripComponentSummary,
} from '../../utils/trips'
import { StarRating } from './StarRating'
import type { TripFormState } from './trip-form.types'

interface TripPreviewStepProps {
  form: TripFormState
  productId: string
}

export function TripPreviewStep({ form, productId }: TripPreviewStepProps) {
  const primaryDestination = form.destinations.find((destination) => destination.isPrimary)
  const startDestination = form.destinations.find(
    (destination) => destination.cityId === form.startDestinationId,
  )
  const endDestination = form.destinations.find(
    (destination) => destination.cityId === form.endDestinationId,
  )

  return (
    <div className="trip-preview">
      <div className="trip-preview-browser">
        <span className="trip-preview-browser-dots">
          <span />
          <span />
          <span />
        </span>
        <span>Trip page preview</span>
        <Badge tone="neutral">Step 8</Badge>
      </div>

      <article className="trip-preview-page">
        <div className="trip-preview-hero">
          {form.heroMedia.desktopImageUrl ? (
            <img
              src={form.heroMedia.desktopImageUrl}
              alt={form.heroMedia.desktopImageAlt || form.title || 'Trip hero'}
              onError={(event) => {
                event.currentTarget.style.display = 'none'
              }}
            />
          ) : (
            <div className="trip-preview-hero-placeholder">
              <Sparkles size={28} />
              <span>Desktop hero image</span>
            </div>
          )}
          <div className="trip-preview-hero-copy">
            <div className="trip-preview-badges">
              <Badge tone="accent">{TRIP_OPERATED_BY_LABELS[form.operatedBy]}</Badge>
              <Badge tone={form.visibility === 'public' ? 'info' : 'neutral'}>
                {TRIP_VISIBILITY_LABELS[form.visibility]}
              </Badge>
              <Badge tone="neutral">{TRIP_LIFECYCLE_LABELS[form.lifecycle]}</Badge>
            </div>
            <h2>{form.title || 'Untitled trip'}</h2>
            {form.summary ? <p>{form.summary}</p> : null}
            <div className="trip-preview-meta">
              <span>
                <MapPin size={13} /> {primaryDestination?.name || 'No primary destination'}
              </span>
              <span>
                <CalendarDays size={13} /> {form.durationDays} days ·{' '}
                {TRIP_TYPE_LABELS[form.tripType]} ·{' '}
                {TRIP_DEPARTURE_MODE_LABELS[form.departureMode]}
              </span>
            </div>
          </div>
        </div>

        <div className="trip-preview-body">
          <section className="trip-preview-section">
            <div className="trip-preview-section-head">
              <div>
                <p className="page-eyebrow">Product</p>
                <h3>About this trip</h3>
              </div>
              <code>{form.tripCode || 'No trip code'}</code>
            </div>
            <p className="trip-preview-description">
              {form.description || 'Add a description in Product Detail to preview it here.'}
            </p>
            {form.content.blocks.length ? (
              <div className="trip-preview-content">
                {form.content.blocks.map((block) => (
                  <ContentPreviewBlock block={block} key={block.id} />
                ))}
              </div>
            ) : null}
            <div className="trip-preview-facts">
              <div>
                <span>Product ID</span>
                <code>{productId || 'Saved on publish'}</code>
              </div>
              <div>
                <span>Slug</span>
                <code>/{form.slug || 'trip-slug'}</code>
              </div>
              <div>
                <span>Start / end</span>
                <strong>
                  {startDestination?.name || '—'} → {endDestination?.name || '—'}
                </strong>
              </div>
              <div>
                <span>Start / end point</span>
                <strong>
                  {form.startPoint || '—'} → {form.endPoint || '—'}
                </strong>
              </div>
            </div>
          </section>

          <section className="trip-preview-section">
            <div className="trip-preview-section-head">
              <div>
                <p className="page-eyebrow">Destination</p>
                <h3>Where you will go</h3>
              </div>
              <Badge tone="neutral">{form.destinations.length} destinations</Badge>
            </div>
            {form.destinations.length ? (
              <div className="trip-preview-destinations">
                {form.destinations.map((destination) => (
                  <span key={destination.cityId}>
                    <MapPin size={12} />
                    {destination.name}
                    {destination.isPrimary ? <Badge tone="accent">Primary</Badge> : null}
                  </span>
                ))}
              </div>
            ) : (
              <p className="trip-preview-muted">Add destinations in Trip Setup.</p>
            )}
          </section>

          <section className="trip-preview-section">
            <div className="trip-preview-section-head">
              <div>
                <p className="page-eyebrow">Itinerary</p>
                <h3>Day by day</h3>
              </div>
              <Badge tone="neutral">{form.days.length} days</Badge>
            </div>
            {form.days.length ? (
              <div className="trip-preview-itinerary">
                {form.days.map((day) => (
                  <div className="trip-preview-day" key={day.id}>
                    <Badge tone={day.kind === 'day' ? 'info' : 'warning'}>{day.label}</Badge>
                    <div>
                      <strong>{day.title || 'Untitled day'}</strong>
                      {day.overnightIn ? <span>Overnight: {day.overnightIn}</span> : null}
                      {day.description ? <p>{day.description}</p> : null}
                      {day.components.length ? (
                        <div className="trip-preview-day-components">
                          {day.components.map((component) => (
                            <span key={component.id}>
                              {tripComponentSummary(component, form.destinations)}
                            </span>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="trip-preview-muted">Build the itinerary in Step 3.</p>
            )}
          </section>

          <div className="trip-preview-two-column">
            <section className="trip-preview-section">
              <div className="trip-preview-section-head">
                <div>
                  <p className="page-eyebrow">Vibe</p>
                  <h3>Is this trip for me?</h3>
                </div>
                <StarRating value={form.vibeMeter.rating} size={15} />
              </div>
              <p className="trip-preview-description">
                {form.vibeMeter.description || 'Add a vibe description in Vibe Meter.'}
              </p>
              <div className="trip-fomo-badges">
                {form.vibeMeter.fomo.womenTravellersInterested ? (
                  <Badge tone="info">
                    <UsersRound size={11} /> Women travellers shown interest
                  </Badge>
                ) : null}
                {form.vibeMeter.fomo.seatsLeft !== null ? (
                  <Badge tone="warning">{form.vibeMeter.fomo.seatsLeft} seats left</Badge>
                ) : null}
                {form.vibeMeter.fomo.peopleInterested !== null ? (
                  <Badge tone="accent">
                    {form.vibeMeter.fomo.peopleInterested} people interested
                  </Badge>
                ) : null}
                {form.vibeMeter.fomo.almostBooked ? (
                  <Badge tone="danger">
                    <Flame size={11} /> Almost Booked
                  </Badge>
                ) : null}
              </div>
            </section>

            <section className="trip-preview-section">
              <div className="trip-preview-section-head">
                <div>
                  <p className="page-eyebrow">Inclusions</p>
                  <h3>What is included</h3>
                </div>
              </div>
              <ul className="trip-preview-list">
                {form.inclusions.length ? (
                  form.inclusions.map((item) => <li key={item}>{item}</li>)
                ) : (
                  <li className="trip-preview-muted">No inclusions added.</li>
                )}
              </ul>
              <div className="trip-preview-section-head trip-preview-subhead">
                <h3>Exclusions</h3>
              </div>
              <ul className="trip-preview-list">
                {form.exclusions.length ? (
                  form.exclusions.map((item) => <li key={item}>{item}</li>)
                ) : (
                  <li className="trip-preview-muted">No exclusions added.</li>
                )}
              </ul>
            </section>
          </div>

          <div className="trip-preview-two-column">
            <section className="trip-preview-section">
              <div className="trip-preview-section-head">
                <div>
                  <p className="page-eyebrow">Reviews</p>
                  <h3>Traveller voices</h3>
                </div>
                <Badge tone="neutral">{form.reviews.length} reviews</Badge>
              </div>
              {form.reviews.length ? (
                <div className="trip-preview-reviews">
                  {form.reviews.map((review) => (
                    <article key={review.id}>
                      <div>
                        <strong>{review.reviewerName}</strong>
                        <StarRating value={review.rating} size={12} />
                      </div>
                      {review.title ? <h4>{review.title}</h4> : null}
                      <p>{review.comment}</p>
                    </article>
                  ))}
                </div>
              ) : (
                <p className="trip-preview-muted">No reviews added.</p>
              )}
            </section>

            <section className="trip-preview-section">
              <div className="trip-preview-section-head">
                <div>
                  <p className="page-eyebrow">Captain</p>
                  <h3>Trip captain</h3>
                </div>
                <Badge tone="neutral">Service pending</Badge>
              </div>
              {form.tripCaptain.name ? (
                <div className="trip-preview-captain">
                  <strong>{form.tripCaptain.name}</strong>
                  <span>{form.tripCaptain.phone || 'No phone'}</span>
                  <span>{form.tripCaptain.email || 'No email'}</span>
                </div>
              ) : (
                <p className="trip-preview-muted">No captain attached.</p>
              )}
            </section>
          </div>

          <section className="trip-preview-section">
            <div className="trip-preview-section-head">
              <div>
                <p className="page-eyebrow">FAQ</p>
                <h3>Questions before booking</h3>
              </div>
              <HelpCircle size={18} className="muted" />
            </div>
            {form.faqs.length ? (
              <div className="trip-preview-faqs">
                {form.faqs.map((faq) => (
                  <article key={faq.id}>
                    <strong>{faq.question}</strong>
                    <p>{faq.answer}</p>
                  </article>
                ))}
              </div>
            ) : (
              <p className="trip-preview-muted">No FAQs added.</p>
            )}
          </section>
        </div>
      </article>
    </div>
  )
}

function plainText(value: unknown): string {
  return typeof value === 'string' ? value.replace(/<[^>]*>/g, '').trim() : ''
}

function ContentPreviewBlock({ block }: { block: TripContentBlock }) {
  if (block.type === 'header') {
    const text = plainText(block.data.text)
    if (!text) {
      return null
    }
    const level = typeof block.data.level === 'number' ? block.data.level : 2
    if (level === 1) {
      return <h2>{text}</h2>
    }
    return level === 3 ? <h4>{text}</h4> : <h3>{text}</h3>
  }

  if (block.type === 'list') {
    const rawItems = Array.isArray(block.data.items) ? block.data.items : []
    const items = rawItems
      .map((item) => {
        if (typeof item === 'string') {
          return plainText(item)
        }
        if (item && typeof item === 'object' && 'content' in item) {
          return plainText((item as { content?: unknown }).content)
        }
        return ''
      })
      .filter(Boolean)
    if (!items.length) {
      return null
    }
    const listItems = items.map((item, index) => <li key={`${item}-${index}`}>{item}</li>)
    return block.data.style === 'ordered' ? (
      <ol className="trip-preview-content-list">{listItems}</ol>
    ) : (
      <ul className="trip-preview-content-list">{listItems}</ul>
    )
  }

  if (block.type === 'checklist') {
    const rawItems = Array.isArray(block.data.items) ? block.data.items : []
    const items = rawItems.map((item, index) => {
      if (!item || typeof item !== 'object') {
        return null
      }
      const entry = item as { text?: unknown; checked?: unknown }
      return (
        <li key={`${plainText(entry.text)}-${index}`}>
          <span aria-hidden="true">{entry.checked ? '☑' : '☐'}</span>
          {plainText(entry.text)}
        </li>
      )
    })
    return items.length ? <ul className="trip-preview-content-checklist">{items}</ul> : null
  }

  if (block.type === 'quote') {
    const text = plainText(block.data.text)
    if (!text) {
      return null
    }
    const caption = plainText(block.data.caption)
    return (
      <blockquote className="trip-preview-content-quote">
        {text}
        {caption ? <cite>{caption}</cite> : null}
      </blockquote>
    )
  }

  if (block.type === 'delimiter') {
    return <hr className="trip-preview-content-divider" />
  }

  const text = plainText(block.data.text)
  return text ? <p>{text}</p> : null
}
