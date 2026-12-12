import { ArrowLeft, ShieldX } from 'lucide-react'
import { Link } from 'react-router-dom'

export function AccessDeniedPage() {
  return (
    <div className="state-page">
      <div className="state-card">
        <span className="state-icon state-icon-danger">
          <ShieldX size={28} />
        </span>
        <p className="page-eyebrow">403 · Access denied</p>
        <h1>Your role doesn’t include this area</h1>
        <p>
          You’re signed in, but your current roles and groups don’t grant the
          permission required for this page. Ask a super admin to update your
          access.
        </p>
        <Link to="/" className="btn btn-primary btn-md">
          <ArrowLeft size={16} />
          Back to overview
        </Link>
      </div>
    </div>
  )
}
