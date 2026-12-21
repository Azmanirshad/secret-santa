import { Gift } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function SiteFooter() {
  return (
    <footer className="site-footer wrap">
      <Link to="/" className="brand brand-small">
        <span className="brand-mark"><Gift size={18} /></span>
        <span>Secret<span className="brand-accent">Santa</span></span>
      </Link>
      <p>A little Christmas magic, wherever you are.</p>
      <nav aria-label="Footer">
        <Link to="/features">Features</Link>
        <Link to="/faq">FAQ</Link>
        <Link to="/privacy">Privacy</Link>
        <Link to="/terms">Terms</Link>
      </nav>
    </footer>
  )
}
