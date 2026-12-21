import { FadeUp } from './Motion'
import { PageShell } from './RoomShell'
import SiteFooter from './SiteFooter'
import { LEGAL } from '../lib/legal'

export function Section({ title, children }) {
  return (
    <section className="legal-section">
      <h2>{title}</h2>
      {children}
    </section>
  )
}

export default function LegalPage({ eyebrow, title, intro, children }) {
  return (
    <>
      <PageShell narrow>
        <FadeUp as="header" className="page-heading">
          <span className="eyebrow">{eyebrow}</span>
          <h1>{title}</h1>
          <p>{intro}</p>
        </FadeUp>
        <FadeUp as="article" delay={0.1} className="card legal">
          {children}
          <p className="legal-meta">Version {LEGAL.version} · Last updated {LEGAL.effectiveDate}</p>
        </FadeUp>
      </PageShell>
      <SiteFooter />
    </>
  )
}
