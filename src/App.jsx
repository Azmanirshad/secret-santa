import { MotionConfig, motion } from 'motion/react'
import { Suspense, lazy, useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import Home from './pages/Home'
import Features from './pages/Features'
import Faq from './pages/Faq'
import CreateRoom from './pages/CreateRoom'
import JoinRoom from './pages/JoinRoom'
import RoomDashboard from './pages/RoomDashboard'
import Reveal from './pages/Reveal'
import Chat from './pages/Chat'
import Wishlist from './pages/Wishlist'
import RoomSettings from './pages/RoomSettings'
import NotFound from './pages/NotFound'
import Privacy from './pages/Privacy'
import Terms from './pages/Terms'
import Stats from './pages/Stats'
import Return from './pages/Return'
import WinterBackground from './components/WinterBackground'
import { isSupabaseConfigured } from './lib/supabase'

// Marketing image/video compositions: development only, left out of the production build.
const Promo = import.meta.env.DEV ? lazy(() => import('./promo/Promo')) : null

// Start each new page at the top (unless a link asked to scroll somewhere).
function ScrollToTop() {
  const { pathname, state } = useLocation()
  useEffect(() => {
    if (!state?.scrollTo) window.scrollTo(0, 0)
  }, [pathname, state])
  return null
}

export default function App() {
  const location = useLocation()
  return (
    // reducedMotion="user": people who turn off animations in their OS settings get none.
    <MotionConfig reducedMotion="user">
      {!isSupabaseConfigured && (
        <div className="setup-banner">Preview mode · Rooms are saved in this browser only until Supabase is connected.</div>
      )}
      <ScrollToTop />
      <WinterBackground />
      <motion.div key={location.pathname} className="route" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}>
        <Routes location={location}>
          <Route path="/" element={<Home />} />
          <Route path="/features" element={<Features />} />
          <Route path="/faq" element={<Faq />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/stats" element={<Stats />} />
          <Route path="/return" element={<Return />} />
          <Route path="/return/:token" element={<Return />} />
          {Promo && <Route path="/promo/:kind" element={<Suspense fallback={null}><Promo /></Suspense>} />}
          <Route path="/create" element={<CreateRoom />} />
          <Route path="/join" element={<JoinRoom />} />
          <Route path="/join/:code" element={<JoinRoom />} />
          <Route path="/room/:code" element={<RoomDashboard />} />
          <Route path="/room/:code/reveal" element={<Reveal />} />
          <Route path="/room/:code/chat" element={<Chat />} />
          <Route path="/room/:code/wishlist" element={<Wishlist />} />
          <Route path="/room/:code/wishlist/:personId" element={<Wishlist />} />
          <Route path="/room/:code/settings" element={<RoomSettings />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </motion.div>
    </MotionConfig>
  )
}
