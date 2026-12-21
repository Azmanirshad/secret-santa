import { ChevronDown } from 'lucide-react'
import { motion } from 'motion/react'
import { Link } from 'react-router-dom'
import { FadeUp, rise, stagger } from '../components/Motion'
import { PageShell } from '../components/RoomShell'
import SiteFooter from '../components/SiteFooter'

const questions = [
  ['Do my friends need an account?', 'No. They open your invite link or type the room code, then enter their name and country. That’s it.'],
  ['How do I get back to my room later?', 'Open SecretSanta in the same browser: your rooms are listed on the home page, and the invite link or room code takes you straight back in. To use another phone or browser (or if you clear your history), tap “Get my return code” in your room and save the room code and your personal code (they come with a link too). On any phone, open the link, or tap “Get back in with your personal code” on the Join page and type both codes. You’re back in as yourself.'],
  ['Can people join from different countries?', 'Yes. The room is online, and the exchange date is shown in each person’s own date format. It works on phones, tablets and computers.'],
  ['Can the host see everybody’s match?', 'No. Each person sees only who they are buying for. The host sees whether names have been drawn, not who has who.'],
  ['How is the draw fair?', 'Names are shuffled at random. Everyone gives exactly one gift and receives exactly one, and nobody can draw themselves.'],
  ['Will I get reminder emails?', 'No. We don’t collect email addresses. The countdown and notices on your room dashboard keep everyone on track.'],
  ['Should I share my home address?', 'Only share it directly with people you trust. SecretSanta doesn’t ask for addresses. Digital gifts are a great option for friends far away.'],
  ['Does it cost anything?', 'No. SecretSanta is free to use.'],
  ['How long is my data kept, and can I delete it?', 'Rooms are deleted automatically 60 days after the exchange date. The host can delete a room permanently at any time in Room settings. See the Privacy Policy for details.'],
]

export default function Faq() {
  return (
    <>
      <PageShell narrow>
        <FadeUp as="header" className="page-heading">
          <span className="eyebrow">FAQ</span>
          <h1>Questions, answered</h1>
          <p>Can’t find what you need? Ask your room’s host.</p>
        </FadeUp>
        <motion.div className="faq-list" variants={stagger(0.05, 0.1)} initial="hidden" animate="show">
          {questions.map(([q, a]) => (
            <motion.details key={q} className="card" variants={rise}>
              <summary>{q}<ChevronDown size={20} aria-hidden="true" /></summary>
              <p>{a}</p>
            </motion.details>
          ))}
        </motion.div>
        <p className="center muted faq-more">Ready? <Link to="/create">Create a room</Link> or <Link to="/join">join one</Link>.</p>
      </PageShell>
      <SiteFooter />
    </>
  )
}
