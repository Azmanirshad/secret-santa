import { Snowflake } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageShell } from '../components/RoomShell'

export default function NotFound() {
  return (
    <PageShell narrow>
      <div className="card empty-state">
        <Snowflake size={40} />
        <h1>Page not found</h1>
        <p className="muted">Let’s get you back to the Christmas magic.</p>
        <Link className="btn btn-red" to="/">Back to home</Link>
      </div>
    </PageShell>
  )
}
