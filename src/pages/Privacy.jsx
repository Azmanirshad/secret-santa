import { Link } from 'react-router-dom'
import LegalPage, { Section } from '../components/LegalPage'
import { LEGAL } from '../lib/legal'

const mail = <a href={`mailto:${LEGAL.contactEmail}`}>{LEGAL.contactEmail}</a>

export default function Privacy() {
  return (
    <LegalPage
      eyebrow="Privacy"
      title="Privacy Policy"
      intro="SecretSanta is built to collect as little as possible. There are no accounts, no email addresses, no adverts and no tracking. This page explains what we do keep, why, for how long, and your rights."
    >
      <Section title="1. Who we are">
        <p>SecretSanta 2026 (“SecretSanta”, “we”, “us”) is a free, non-commercial website run by {LEGAL.operatorName}, an individual based in {LEGAL.operatorLocation}. For data protection law, {LEGAL.operatorName} is the <strong>controller</strong> of the personal data described here.</p>
        <p>Contact for anything about privacy: {mail}. There’s no separate Data Protection Officer: privacy questions come straight to the operator.</p>
      </Section>

      <Section title="2. What we collect">
        <p>We only store what you type into the app, plus what’s needed to keep it running safely.</p>
        <table className="legal-table">
          <thead><tr><th>Data</th><th>Where it comes from</th><th>Who can see it</th></tr></thead>
          <tbody>
            <tr><td>A random guest ID and sign-in token</td><td>Created automatically when you first create or join a room. It isn’t linked to your name, email or phone.</td><td>Nobody. It stays in your browser and our database.</td></tr>
            <tr><td>Your return code (only if you ask for one)</td><td>Made when you tap “Get my return code”. We keep only a scrambled fingerprint of it, never the code itself. To stop guessing, we note the time of each wrong code typed from your guest session and delete that note after an hour.</td><td>Nobody. Only you have the code.</td></tr>
            <tr><td>Your display name and (optionally) country</td><td>You, when you create or join a room</td><td>People in the same room</td></tr>
            <tr><td>Room details: name, description, exchange date, budget, currency, size limit</td><td>The host</td><td>People in the room</td></tr>
            <tr><td>Who you are buying for</td><td>The random draw</td><td>Only you. The host can’t see it.</td></tr>
            <tr><td>Wishlist items, links, notes, interests and favourite colours</td><td>You</td><td>You and the one person who drew you</td></tr>
            <tr><td>Chat messages</td><td>You</td><td>People in the room. If you post anonymously, nobody else can see it was you, including the host.</td></tr>
            <tr><td>Technical data: IP address, browser type, time of request</td><td>Your browser, automatically</td><td>Our hosting providers, in short-lived security logs</td></tr>
          </tbody>
        </table>
        <p>We <strong>don’t</strong> ask for or want: email addresses, phone numbers, home addresses, payment details, dates of birth, photos or any sensitive data (such as health, religion or political views). Please don’t put these in wishlists or chat.</p>
      </Section>

      <Section title="3. Why we use it, and our legal basis">
        <ul>
          <li><strong>To run the Secret Santa you asked for</strong>: rooms, the draw, wishlists and chat. Legal basis: necessary to provide the service you ask for under our <Link to="/terms">Terms</Link> (UK GDPR Article 6(1)(b); Sri Lanka PDPA, Schedule I, contractual necessity).</li>
          <li><strong>To keep the service secure and working</strong>: stopping spam and abuse (for example, limiting how many rooms or messages can be created), fixing faults. Legal basis: our legitimate interests in running a safe service (UK GDPR Article 6(1)(f); PDPA, Schedule I, legitimate interests). These are low-impact, and expected by anyone using a website.</li>
          <li><strong>To meet legal obligations</strong>, if we’re ever lawfully required to (UK GDPR Article 6(1)(c)).</li>
        </ul>
        <p>We do <strong>not</strong> sell data, share it with advertisers, use it for marketing, build profiles of people, or make automated decisions with legal or similar effects. The name draw is random and only decides who buys a gift for whom.</p>
      </Section>

      <Section title="4. Cookies and browser storage">
        <p>We don’t use cookies, analytics services or tracking pixels. The app saves a few items in your browser’s local storage that it can’t work without: your guest sign-in token, and the name and country you last used so you don’t have to retype them. These are “strictly necessary”, so no consent banner is needed (UK PECR regulation 6). You can clear them at any time in your browser settings, but you may lose access to your rooms.</p>
        <p>Fonts and all other files are served with the website itself, so no request goes to Google or any other third party when you visit.</p>
        <p><strong>Visit counter:</strong> each time the website is opened, we add one to a single total for that day (for example, “21 December: 120 visits”). Nothing about you is recorded with it: no IP address, device, browser or page, and nothing is stored on your device. It only tells us how many times the site was opened.</p>
      </Section>

      <Section title="5. Who processes data for us">
        <p>We use two service providers. They process data only to provide their service to us, under their data processing terms.</p>
        <ul>
          <li><strong>Supabase</strong> (Supabase Inc., USA) hosts our database and guest sign-in. The database runs in {LEGAL.dataRegion} on Amazon Web Services. Supabase’s Data Processing Addendum includes the EU Standard Contractual Clauses and the UK Addendum for any access from outside the UK/EU.</li>
          <li><strong>GitHub Pages</strong> (GitHub Inc., a Microsoft company, USA) serves the website files. GitHub may log visitors’ IP addresses for security. GitHub is certified under the EU–US Data Privacy Framework and its UK extension.</li>
        </ul>
        <p>We’d only otherwise share data if the law required us to, for example a valid request from the police or a court.</p>
      </Section>

      <Section title="6. International transfers">
        <p>Our database is in {LEGAL.dataRegion}. If you use SecretSanta from elsewhere, including the UK or Sri Lanka, your data is sent there. The UK recognises the EU as giving adequate protection. Where our providers access data from the USA or other countries, they use the safeguards above (Standard Contractual Clauses, the UK Addendum, or the Data Privacy Framework). Under the Sri Lanka Personal Data Protection Act we rely on these same binding safeguards for transfers out of Sri Lanka.</p>
      </Section>

      <Section title="7. How long we keep it">
        <ul>
          <li><strong>Rooms and everything in them</strong> (names, countries, the draw, wishlists and chat) are deleted automatically {LEGAL.roomRetentionDays} days after the exchange date, and in any case {LEGAL.roomMaxMonths} months after the room was created.</li>
          <li>The host can <strong>delete a room permanently at any time</strong> in Room settings. Deletion is immediate.</li>
          <li><strong>Guest sign-ins</strong> that aren’t in any room are deleted after {LEGAL.guestRetentionDays} days.</li>
          <li><strong>Technical logs</strong> are kept by our providers for a short time (usually days, not months) under their own policies.</li>
          <li>Our database provider may keep short-term backups for disaster recovery. These are overwritten on a rolling basis, so deleted data disappears from them soon after.</li>
        </ul>
      </Section>

      <Section title="8. How we protect it">
        <ul>
          <li>All traffic is encrypted (HTTPS). The database is encrypted at rest.</li>
          <li>Database rules mean each person can only read what they’re allowed to: only you can see your match, only you and your Santa can see your wishlist, and nobody can see who wrote an anonymous message.</li>
          <li>Room changes go through checked server functions. Visitors who aren’t signed in can’t read or change anything.</li>
          <li>Limits on how many rooms and messages can be created reduce abuse.</li>
          <li>We test these protections before each release, and keep a record of the results.</li>
        </ul>
        <p>No system is perfectly secure. If a breach affects your data and is likely to put you at risk, we’ll tell the regulator and, where required, you, as the law requires.</p>
      </Section>

      <Section title="9. Your rights">
        <p>You have the right to: <strong>access</strong> your data; have it <strong>corrected</strong>; have it <strong>erased</strong>; <strong>restrict</strong> or <strong>object</strong> to how we use it; and receive it in a <strong>portable</strong> format. Sri Lanka’s PDPA gives similar rights, including withdrawing consent and asking for a review of decisions.</p>
        <p>Many of these you can do yourself: edit your wishlist, leave a room before the draw, or ask the host to delete the room. For anything else, email {mail} with the room code and the name you used. Because there are no accounts, we may ask you to confirm something only a room member would know, so we don’t give your data to someone else. We’ll reply within one month. It’s free.</p>
        <p>If you’re unhappy with how we handle your data, please contact us first. You can also complain to the regulator:</p>
        <ul>
          <li>UK: Information Commissioner’s Office (ICO), <a href="https://ico.org.uk/make-a-complaint/" target="_blank" rel="noreferrer">ico.org.uk/make-a-complaint</a></li>
          <li>Sri Lanka: Data Protection Authority of Sri Lanka, <a href="https://www.dpa.gov.lk" target="_blank" rel="noreferrer">dpa.gov.lk</a></li>
          <li>EU/EEA: your local data protection authority</li>
        </ul>
      </Section>

      <Section title="10. Children">
        <p>You must be at least {LEGAL.minimumAge} to use SecretSanta. If you’re under 18, please ask a parent or guardian before taking part. We don’t knowingly collect data from children under {LEGAL.minimumAge}. If you think a child has used the service, contact us and we’ll delete their data.</p>
      </Section>

      <Section title="11. Changes to this policy">
        <p>If we change this policy we’ll update the date below and, for important changes, show a notice in the app. The previous versions are kept in our public code history.</p>
      </Section>
    </LegalPage>
  )
}
