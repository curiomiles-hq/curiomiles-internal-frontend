import { Star } from 'lucide-react'

interface StarRatingProps {
  value: number
  onChange?: (value: number) => void
  size?: number
  label?: string
}

export function StarRating({ value, onChange, size = 18, label }: StarRatingProps) {
  const stars = [1, 2, 3, 4, 5]
  return (
    <div className="star-rating" role={onChange ? 'radiogroup' : undefined} aria-label={label}>
      {stars.map((star) => {
        const filled = star <= value
        if (!onChange) {
          return (
            <span
              className={`star-rating-star${filled ? ' is-filled' : ''}`}
              key={star}
              aria-hidden="true"
            >
              <Star size={size} fill={filled ? 'currentColor' : 'none'} />
            </span>
          )
        }

        return (
          <button
            type="button"
            className={`star-rating-button${filled ? ' is-filled' : ''}`}
            key={star}
            aria-label={`Rate ${star} out of 5`}
            aria-pressed={value === star}
            onClick={() => onChange(star)}
          >
            <Star size={size} fill={filled ? 'currentColor' : 'none'} />
          </button>
        )
      })}
    </div>
  )
}
