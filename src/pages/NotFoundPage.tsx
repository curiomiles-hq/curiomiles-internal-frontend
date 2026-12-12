import { ArrowLeft, Compass } from 'lucide-react'
import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <div className="state-page">
      <div className="state-card">
        <span className="state-icon">
          <Compass size={28} />
        </span>
        <p className="page-eyebrow">404 · Off the map</p>
        <h1>This page doesn’t exist</h1>
        <p>The route you followed isn’t part of the internal workspace.</p>
        <Link to="/" className="btn btn-primary btn-md">
          <ArrowLeft size={16} />
          Back to overview
        </Link>
      </div>
    </div>
  )
}
