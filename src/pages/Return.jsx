// Opening a return link: /#/return/<secret> → back into the room as yourself.
import { KeyRound } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { PageShell } from '../components/RoomShell'
import { openReturnLink } from '../lib/api'

export default function Return() {
  const { token } = useParams()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true
    openReturnLink(token)
      .then((code) => navigate(`/room/${code}`, { replace: true, state: { returned: true } }))
      .catch((err) => setError(err.message))
  }, [token, navigate])

  return (
    <PageShell narrow>
      <div className="card center return-page">
        <span className="action-icon gold"><KeyRound size={24} /></span>
        {!error ? (
          <>
            <h1>Getting you back in…</h1>
            <p className="muted">Opening your room.</p>
          </>
        ) : (
          <>
            <h1>That didn’t work</h1>
            <p role="alert">{error}</p>
            <Link className="btn btn-red" to="/join">Join with a room code</Link>
          </>
        )}
      </div>
    </PageShell>
  )
}
