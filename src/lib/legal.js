// One place for the details the Privacy Policy and Terms depend on.
// Fill in OPERATOR_NAME and CONTACT_EMAIL before publishing; see docs/legal/README.md.
export const LEGAL = {
  operatorName: '[Your full name]',
  contactEmail: '[your-contact-email]',
  // Where the operator lives decides the main law that applies (see docs/legal).
  operatorLocation: 'Sri Lanka',
  effectiveDate: '21 December 2026',
  version: '1.0',
  // Where the database runs (Supabase project region).
  dataRegion: 'Ireland (European Union)',
  // How long data is kept. Keep these in step with
  // supabase/migrations/20261221120000_retention_and_deletion.sql.
  roomRetentionDays: 60,
  roomMaxMonths: 12,
  guestRetentionDays: 7,
  minimumAge: 13,
}

export const isLegalComplete = !LEGAL.operatorName.startsWith('[') && !LEGAL.contactEmail.startsWith('[')
