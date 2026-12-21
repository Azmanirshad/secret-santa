import { motion } from 'motion/react'
import { rise } from './Motion'

export default function FeatureCard({ icon: Icon, title, description, soon = false }) {
  return (
    <motion.article className="feature-card card" variants={rise} whileHover={{ y: -4 }}>
      <span className="feature-icon"><Icon size={22} /></span>
      <h3>{title} {soon && <span className="pill pill-muted">Coming soon</span>}</h3>
      <p>{description}</p>
    </motion.article>
  )
}
