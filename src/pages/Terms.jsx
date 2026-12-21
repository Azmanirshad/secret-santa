import { Link } from 'react-router-dom'
import LegalPage, { Section } from '../components/LegalPage'
import { LEGAL } from '../lib/legal'

const mail = <a href={`mailto:${LEGAL.contactEmail}`}>{LEGAL.contactEmail}</a>

export default function Terms() {
  return (
    <LegalPage
      eyebrow="Terms"
      title="Terms of Use"
      intro="The short version: SecretSanta is a free tool for organising gift exchanges with people you know. Be kind, don’t share things that put people at risk, and remember the gifts themselves are between you and your friends."
    >
      <Section title="1. About these terms">
        <p>These terms apply when you use SecretSanta 2026, a free website run by {LEGAL.operatorName} (“we”, “us”). By creating or joining a room you agree to them. Our <Link to="/privacy">Privacy Policy</Link> explains how we handle personal data. Contact: {mail}.</p>
      </Section>

      <Section title="2. Who can use it">
        <p>You must be at least {LEGAL.minimumAge}. If you’re under 18, you need permission from a parent or guardian. Hosts should only invite people they know.</p>
      </Section>

      <Section title="3. What the service does">
        <p>SecretSanta lets a host create a room, invite people with a code, draw names at random, and gives each person a private match, wishlist and room chat. It doesn’t buy, sell, ship or pay for gifts. Any gift, delivery, cost or address you share is arranged directly between you and the other people, and is your responsibility.</p>
        <p>There are no accounts. Your access to a room is tied to the browser you used. If you clear your browser data or change device, you may lose access and we may not be able to restore it.</p>
      </Section>

      <Section title="4. Hosts">
        <p>The host decides the room’s details, who stays in it, when names are drawn, and when it is closed or deleted. Hosts must not invite people without a good reason, and should delete the room if a member asks for their data to be removed.</p>
      </Section>

      <Section title="5. Acceptable use">
        <p>Please don’t:</p>
        <ul>
          <li>post anything unlawful, hateful, harassing, sexual, threatening or that invades someone’s privacy;</li>
          <li>share home addresses, phone numbers, bank or payment details, or other sensitive information in wishlists or chat;</li>
          <li>add links to harmful, misleading or malicious websites;</li>
          <li>pretend to be someone else, or join rooms you weren’t invited to;</li>
          <li>try to find out who drew you, who wrote anonymous messages, or other people’s data by technical means;</li>
          <li>overload, scan, attack or reverse-engineer the service, or use bots to create rooms or messages.</li>
        </ul>
        <p>We may remove content or rooms, or block access, if these rules are broken or to protect others.</p>
      </Section>

      <Section title="6. Your content">
        <p>You keep ownership of what you write. You let us store and show it to the people in your room only as needed to run the service. You’re responsible for what you post.</p>
      </Section>

      <Section title="7. Availability">
        <p>SecretSanta is free and provided “as is”. We try to keep it running, but we don’t promise it will always be available, error-free, or that data won’t be lost. Rooms are deleted automatically after the exchange (see the <Link to="/privacy">Privacy Policy</Link>), so keep a note of anything you need. We may change or stop the service at any time.</p>
      </Section>

      <Section title="8. Liability">
        <p>As far as the law allows, we aren’t responsible for: gifts, purchases, deliveries or costs between users; anything users post or do; or any indirect loss. Because the service is free, our total responsibility to you is limited to £50.</p>
        <p>Nothing in these terms limits liability that can’t legally be limited, such as for death or personal injury caused by negligence, or for fraud, and nothing affects your statutory rights as a consumer.</p>
      </Section>

      <Section title="9. Changes, law and disputes">
        <p>We may update these terms; the date below shows the latest version. If you keep using the service after a change, the new terms apply.</p>
        <p>These terms are governed by the laws of England and Wales. If you live elsewhere you keep the protection of your own country’s mandatory laws, and can bring a claim in your local courts. Please contact us first; most problems can be sorted out quickly.</p>
      </Section>
    </LegalPage>
  )
}
