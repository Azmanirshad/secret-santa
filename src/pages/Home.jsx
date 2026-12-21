import { ChevronRight, Gift, Snowflake, Sparkles, Users } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import SiteHeader from '../components/SiteHeader'
import SiteFooter from '../components/SiteFooter'
import Snowfall from '../components/Snowfall'
import SantaScene from '../components/SantaScene'
import { StatusPill } from '../components/RoomShell'
import { rise, stagger } from '../components/Motion'
import { useMyRooms } from '../lib/api'

const steps = [
  { icon: Gift, tone: 'gold', title: 'Create a Room', text: 'Set up in seconds' },
  { icon: Users, tone: 'blue', title: 'Invite Friends', text: 'Share the link or code' },
  { icon: Snowflake, tone: 'white', title: 'Draw Names', text: 'Fair and automatic' },
  { icon: Sparkles, tone: 'red', title: 'Reveal Privately', text: 'See who you have' },
]

export default function Home() {
  const location = useLocation()
  const myRooms = useMyRooms()

  // Arriving from another page via the "How it works" header link.
  useEffect(() => {
    const id = location.state?.scrollTo
    if (id) document.getElementById(id)?.scrollIntoView()
  }, [location.key, location.state])

  return (
    <div className="page">
      <div className="hero-panel">
        <Snowfall />
        <SiteHeader />
        <main>
          <section className="hero">
            <motion.div className="hero-copy" variants={stagger(0.1, 0.05)} initial="hidden" animate="show">
              <motion.span variants={rise} className="pill pill-green"><Snowflake size={14} className="spin-slow" /> Online Secret Santa</motion.span>
              <motion.h1 variants={rise}>
                Play Secret Santa <span className="text-red">with friends,</span> no matter where you are<span className="text-red">.</span>
              </motion.h1>
              <motion.p variants={rise} className="lede">Create a room, invite your friends, and let us handle the random draw — simple, private, and festive.</motion.p>
              <motion.div variants={rise} className="hero-actions">
                <motion.span whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }} className="btn-motion">
                  <Link className="btn btn-red btn-lg" to="/create"><Gift size={18} className="wiggle-on-hover" /> Create a Room</Link>
                </motion.span>
                <motion.span whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }} className="btn-motion">
                  <Link className="btn btn-outline btn-lg" to="/join">Join a Room</Link>
                </motion.span>
              </motion.div>
              <motion.p variants={rise} className="hero-footnote">No sign-up. Just your name and a room code.</motion.p>
            </motion.div>
            <SantaScene />
          </section>

          <motion.ol className="steps-strip" id="how-it-works" aria-label="How it works"
            variants={stagger(0.1, 0.5)} initial="hidden" animate="show">
            {steps.map(({ icon: Icon, tone, title, text }) => (
              <motion.li key={title} variants={rise}>
                <motion.span className={`step-icon tone-${tone}`} whileHover={{ rotate: -8, scale: 1.08 }}><Icon size={22} /></motion.span>
                <span><strong>{title}</strong><small>{text}</small></span>
              </motion.li>
            ))}
          </motion.ol>
        </main>
      </div>

      {myRooms.length > 0 && (
        <section className="wrap my-rooms" aria-labelledby="my-rooms-title">
          <h2 id="my-rooms-title">Your rooms</h2>
          <motion.div className="room-links" variants={stagger(0.06)} initial="hidden" whileInView="show" viewport={{ once: true }}>
            {myRooms.map((room) => (
              <motion.div key={room.code} variants={rise}>
                <Link to={`/room/${room.code}`} className="room-link card">
                  <span>
                    <strong>{room.name}</strong>
                    <small>{room.code}{room.count != null && ` · ${room.count} people`}</small>
                  </span>
                  <StatusPill status={room.status} />
                  <ChevronRight size={18} />
                </Link>
              </motion.div>
            ))}
          </motion.div>
        </section>
      )}

      <SiteFooter />
    </div>
  )
}
