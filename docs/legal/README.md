# Legal and data protection file

This folder is the evidence pack for SecretSanta 2026. If a user, a regulator (the UK ICO or
Sri Lanka's Data Protection Authority) or a court ever asks how personal data is handled,
these documents show what the service does, why, and what was done to protect it.

> **Not legal advice.** These documents were drafted carefully against UK GDPR, the Data
> Protection Act 2018, PECR and the Sri Lanka Personal Data Protection Act No. 9 of 2022, but
> they were not written by a lawyer. For anything beyond a hobby project (or if you receive a
> complaint or a letter from a regulator), have a qualified data protection lawyer review them.

## What's here

| File | What it is | When you need it |
|---|---|---|
| [data-protection-file.md](data-protection-file.md) | Record of processing (ROPA), data inventory, lawful bases, legitimate interests assessment, processors, transfers, retention, security measures, DPIA screening | Any regulator enquiry; shows accountability (UK GDPR Art. 5(2), 30) |
| [incidents-and-requests.md](incidents-and-requests.md) | Step-by-step plans for a data breach and for people asking for their data or for it to be deleted | When something goes wrong, or someone emails a request |
| [security-test-report.md](security-test-report.md) | Dated results of the security tests | Shows the protections were tested, not just claimed |
| Privacy Policy: [src/pages/Privacy.jsx](../../src/pages/Privacy.jsx) | The public policy at `/#/privacy` | Linked from every page footer and the join/create forms |
| Terms of Use: [src/pages/Terms.jsx](../../src/pages/Terms.jsx) | The public terms at `/#/terms` | Same |
| [src/lib/legal.js](../../src/lib/legal.js) | Name, contact email, dates and retention periods used by the pages | Edit this when details change |

Old versions of every document are kept automatically in the Git history, with dates. That's
your record of what the policy said at any point in time.

## Before launch: things only you can do

- [ ] **Put your full name and contact email in [src/lib/legal.js](../../src/lib/legal.js).** The policy
      must say who the controller is and how to reach them (UK GDPR Art. 13(1)(a)). Use an
      email you'll check; requests have a one-month deadline.
- [ ] **Sign Supabase's Data Processing Addendum (DPA).** In the Supabase dashboard go to
      Organization settings → Legal documents and request or sign the DPA. Save a PDF copy
      somewhere private (not in this public repo). This is the Art. 28 contract with your processor.
- [ ] **Keep a private copy** of anything that names you or contains user data. This repo is
      public: never commit exports, emails from users or breach details.
- [ ] **Decide on the ICO fee when you move to the UK** (see below).

## Which laws apply, and what that means for you

**While you live in Sri Lanka**
- The **Sri Lanka PDPA (No. 9 of 2022)** applies to you as a controller based there. Its
  provisions have been coming into force in stages; check [dpa.gov.lk](https://www.dpa.gov.lk) for
  which duties are live (for example registration, or appointing a Data Protection Officer)
  and whether the Authority's rules exempt small, non-commercial controllers.
- **UK GDPR** also applies, because the site is offered to people in the UK (Art. 3(2)), and
  **EU GDPR** applies the same way for people in the EU. Non-UK/EU controllers normally need a
  representative there (Art. 27), but there is an exemption for processing that is occasional,
  low-risk and involves no special category data. SecretSanta was designed to fit that
  exemption: no sensitive data, minimal data, automatic deletion. The reasoning is recorded in
  the data protection file.

**After you move to the UK (planned February 2027)**
- UK GDPR and the Data Protection Act 2018 apply directly; the ICO is your regulator.
- **ICO data protection fee.** Most controllers must pay a yearly fee (tier 1, the lowest,
  is for small organisations and individuals; check the current amount at ico.org.uk). Purely
  personal or household use is exempt, but a public website used by other people is unlikely to
  count. Use the ICO's self-assessment at `ico.org.uk/fee` and pay if it says so. Not paying a
  fee you owe can lead to a fine.
- Update `operatorLocation` in [src/lib/legal.js](../../src/lib/legal.js) to "the United Kingdom" and bump
  `version` and `effectiveDate`. The Terms already use the law of England and Wales.

## If you change how the app uses data

Any new kind of data (emails, photos, addresses, analytics, payments, a new provider) means:
1. update the data protection file (inventory, processors, lawful basis);
2. re-check the DPIA screening;
3. update the Privacy Policy, bump its version and date;
4. re-run the security tests and add the results to the report.
