import { Gift, Menu, X } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'

export default function SiteHeader() {
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)

  // "How it works" is the steps strip on the home page. HashRouter owns the URL hash,
  // so scroll in place on the home page; elsewhere go home and let Home scroll on arrival.
  const goToHowItWorks = (event) => {
    close()
    if (pathname !== '/') return
    event.preventDefault()
    document.getElementById('how-it-works')?.scrollIntoView()
  }

  return (
    <header className="site-header">
      <Link to="/" className="brand" onClick={close} aria-label="SecretSanta home">
        <span className="brand-mark"><Gift size={22} strokeWidth={2.2} /></span>
        <span>Secret<span className="brand-accent">Santa</span></span>
      </Link>

      <nav id="main-nav" className={`main-nav${open ? ' is-open' : ''}`} aria-label="Main">
        <Link to="/" state={{ scrollTo: 'how-it-works' }} onClick={goToHowItWorks}>How it works</Link>
        <NavLink to="/features" onClick={close}>Features</NavLink>
        <NavLink to="/faq" onClick={close}>FAQ</NavLink>
        <NavLink to="/join" className="mobile-only" onClick={close}>Join a Room</NavLink>
      </nav>

      <div className="header-actions">
        <Link className="btn btn-outline hide-mobile" to="/join">Join a Room</Link>
        <Link className="btn btn-red" to="/create" onClick={close}>Create Room</Link>
        <button
          type="button"
          className="icon-btn menu-toggle"
          aria-expanded={open}
          aria-controls="main-nav"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
    </header>
  )
}
