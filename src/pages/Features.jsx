import { BadgeCheck, CalendarDays, Coins, EyeOff, Gift, Globe2, Heart, LockKeyhole, MessageCircle, PackageCheck, PartyPopper, Shuffle, UserX } from 'lucide-react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import FeatureCard from '../components/FeatureCard'
import { FadeUp, stagger } from '../components/Motion'
import { PageShell } from '../components/RoomShell'
import SiteFooter from '../components/SiteFooter'

const features = [
  { icon: UserX, title: 'No accounts', description: 'Friends join with a room code and their name. No email, no password, no sign-up.' },
  { icon: Shuffle, title: 'Fair, automatic draw', description: 'Everyone gives one gift and gets one gift. Nobody ever draws themselves.' },
  { icon: EyeOff, title: 'Private reveal', description: 'Each person sees only their own match. Even the host can’t see who has who.' },
  { icon: Heart, title: 'Wishlists', description: 'Share gift ideas, links, interests and favourite colours so your Santa can pick well.' },
  { icon: MessageCircle, title: 'Room chat', description: 'Chat with the group, or post as a Secret Santa to ask questions without giving yourself away.' },
  { icon: CalendarDays, title: 'Countdown', description: 'The exchange date and a countdown stay on everyone’s dashboard. No reminder emails.' },
  { icon: Globe2, title: 'Made for everywhere', description: 'Friends in different countries, with dates shown in each person’s own format.' },
  { icon: BadgeCheck, title: 'Host controls', description: 'Edit room details, remove people before the draw, redraw and close the room.' },
]

const coming = [
  { icon: PackageCheck, title: 'Gift tracking', description: 'Mark your gift as planning, purchased, sent or delivered.' },
  { icon: Coins, title: 'Currency helper', description: 'See the budget in your own currency, as a rough guide.' },
  { icon: Gift, title: 'Digital gift ideas', description: 'Ideas that work across borders with no shipping.' },
  { icon: PartyPopper, title: 'Identity reveal', description: 'On exchange day, reveal who you were and share gift photos.' },
  { icon: LockKeyhole, title: 'Exclusions', description: 'Stop partners or housemates from drawing each other.' },
]

export default function Features() {
  return (
    <>
      <PageShell>
        <FadeUp as="header" className="page-heading">
          <span className="eyebrow">Features</span>
          <h1>Everything your gift exchange needs</h1>
          <p>Simple for guests, fair for everyone, private where it matters.</p>
        </FadeUp>
        <motion.div className="feature-grid" variants={stagger(0.07)} initial="hidden" whileInView="show" viewport={{ once: true, margin: '-60px' }}>
          {features.map((f) => <FeatureCard key={f.title} {...f} />)}
        </motion.div>

        <h2 className="section-title">On the way</h2>
        <motion.div className="feature-grid" variants={stagger(0.07)} initial="hidden" whileInView="show" viewport={{ once: true, margin: '-60px' }}>
          {coming.map((f) => <FeatureCard key={f.title} {...f} soon />)}
        </motion.div>

        <FadeUp inView className="cta-card">
          <div>
            <h2>Ready to start?</h2>
            <p>Your friends are one code away.</p>
          </div>
          <Link className="btn btn-light btn-lg" to="/create"><Gift size={18} /> Create a Room</Link>
        </FadeUp>
      </PageShell>
      <SiteFooter />
    </>
  )
}
