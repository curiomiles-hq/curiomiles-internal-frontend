import { Image, ImagePlus, Monitor, Smartphone } from 'lucide-react'

import type { TripHeroMedia } from '../../api/types'
import { Field } from '../ui/Field'

interface MediaStepProps {
  media: TripHeroMedia
  onChange: (patch: Partial<TripHeroMedia>) => void
}

export function MediaStep({ media, onChange }: MediaStepProps) {
  return (
    <div className="trip-step-stack">
      <div className="trip-media-note">
        <ImagePlus size={17} />
        <div>
          <strong>Media Library integration is next</strong>
          <p>
            Use direct image URLs for now. This step will switch to the Media Library
            picker when that service is available.
          </p>
        </div>
      </div>

      <div className="trip-media-grid">
        <section className="trip-media-editor">
          <div className="trip-media-editor-head">
            <span className="trip-media-icon">
              <Monitor size={17} />
            </span>
            <div>
              <h3>Desktop hero</h3>
              <p>Wide image for desktop trip pages.</p>
            </div>
          </div>
          <div className="trip-media-preview trip-media-preview-desktop">
            {media.desktopImageUrl ? (
              <img
                src={media.desktopImageUrl}
                alt={media.desktopImageAlt || 'Desktop hero preview'}
                onError={(event) => {
                  event.currentTarget.style.display = 'none'
                }}
              />
            ) : (
              <div className="trip-media-placeholder">
                <Image size={22} />
                <span>Desktop preview</span>
              </div>
            )}
          </div>
          <Field label="Desktop image URL" htmlFor="trip-hero-desktop-url">
            <input
              id="trip-hero-desktop-url"
              className="input"
              value={media.desktopImageUrl}
              onChange={(event) => onChange({ desktopImageUrl: event.target.value })}
              placeholder="https://cdn.curiomiles.com/trips/hero-desktop.jpg"
            />
          </Field>
          <Field label="Desktop alt text" htmlFor="trip-hero-desktop-alt">
            <input
              id="trip-hero-desktop-alt"
              className="input"
              value={media.desktopImageAlt}
              onChange={(event) => onChange({ desktopImageAlt: event.target.value })}
              placeholder="Describe the hero image"
            />
          </Field>
        </section>

        <section className="trip-media-editor">
          <div className="trip-media-editor-head">
            <span className="trip-media-icon">
              <Smartphone size={17} />
            </span>
            <div>
              <h3>Mobile hero</h3>
              <p>Portrait-friendly image for mobile trip pages.</p>
            </div>
          </div>
          <div className="trip-media-preview trip-media-preview-mobile">
            {media.mobileImageUrl ? (
              <img
                src={media.mobileImageUrl}
                alt={media.mobileImageAlt || 'Mobile hero preview'}
                onError={(event) => {
                  event.currentTarget.style.display = 'none'
                }}
              />
            ) : (
              <div className="trip-media-placeholder">
                <Image size={22} />
                <span>Mobile preview</span>
              </div>
            )}
          </div>
          <Field label="Mobile image URL" htmlFor="trip-hero-mobile-url">
            <input
              id="trip-hero-mobile-url"
              className="input"
              value={media.mobileImageUrl}
              onChange={(event) => onChange({ mobileImageUrl: event.target.value })}
              placeholder="https://cdn.curiomiles.com/trips/hero-mobile.jpg"
            />
          </Field>
          <Field label="Mobile alt text" htmlFor="trip-hero-mobile-alt">
            <input
              id="trip-hero-mobile-alt"
              className="input"
              value={media.mobileImageAlt}
              onChange={(event) => onChange({ mobileImageAlt: event.target.value })}
              placeholder="Describe the mobile hero image"
            />
          </Field>
        </section>
      </div>
    </div>
  )
}
