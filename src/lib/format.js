export const CURRENCIES = ['GBP', 'USD', 'EUR', 'CAD', 'AUD', 'INR', 'PKR', 'AED', 'SAR', 'JPY', 'SGD', 'NZD', 'ZAR', 'BRL', 'MXN']

export const COUNTRIES = [
  'Australia', 'Bangladesh', 'Brazil', 'Canada', 'China', 'Egypt', 'France', 'Germany', 'India', 'Indonesia',
  'Ireland', 'Italy', 'Japan', 'Kenya', 'Malaysia', 'Mexico', 'Netherlands', 'New Zealand', 'Nigeria', 'Norway',
  'Pakistan', 'Philippines', 'Poland', 'Portugal', 'Qatar', 'Saudi Arabia', 'Singapore', 'South Africa',
  'South Korea', 'Spain', 'Sweden', 'Switzerland', 'Turkey', 'United Arab Emirates', 'United Kingdom', 'United States',
]

const REGION_CURRENCY = { GB: 'GBP', US: 'USD', CA: 'CAD', AU: 'AUD', IN: 'INR', PK: 'PKR', AE: 'AED', SA: 'SAR', JP: 'JPY', SG: 'SGD', NZ: 'NZD', ZA: 'ZAR', BR: 'BRL', MX: 'MXN', DE: 'EUR', FR: 'EUR', ES: 'EUR', IT: 'EUR', IE: 'EUR', NL: 'EUR', PT: 'EUR' }

export function guessCurrency() {
  const region = navigator.language?.split('-')[1]?.toUpperCase()
  return REGION_CURRENCY[region] ?? 'GBP'
}

export function money(amount, currency) {
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount)
  } catch {
    return `${amount} ${currency}`
  }
}

// Event dates are calendar days (YYYY-MM-DD), shown in each person's own locale.
const parseDay = (iso) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const longDate = (iso) => parseDay(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })

export function daysUntil(iso) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return Math.round((parseDay(iso) - today) / 86400000)
}

export function countdownLabel(days) {
  if (days > 1) return `${days} days to go`
  if (days === 1) return 'Tomorrow!'
  if (days === 0) return 'It’s exchange day!'
  return 'Exchange day has passed'
}

export const todayIso = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export const time = (iso) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

export const initials = (name = '') =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('') || '?'

const AVATAR_COLOURS = ['#1d7874', '#2d6a4f', '#b3202c', '#6d4aa0', '#9c3d7a', '#2f5d8a', '#8a5a12', '#4a6b23']

export function avatarColour(id = '') {
  let hash = 0
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return AVATAR_COLOURS[hash % AVATAR_COLOURS.length]
}
