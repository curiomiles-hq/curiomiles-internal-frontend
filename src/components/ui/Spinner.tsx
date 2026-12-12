interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg'
  label?: string
}

export function Spinner({ size = 'md', label = 'Loading' }: SpinnerProps) {
  return (
    <span className={`spinner spinner-${size}`} role="status" aria-label={label}>
      <span className="sr-only">{label}</span>
    </span>
  )
}

export function FullPageLoader({ label = 'Loading workspace' }: { label?: string }) {
  return (
    <div className="full-page-loader">
      <div className="loader-mark">
        <span className="loader-ring" />
        <span className="loader-letter">C</span>
      </div>
      <p>{label}</p>
    </div>
  )
}
