/**
 * Indian Standard Time helpers. Everything is computed in the Asia/Kolkata timezone
 * with Intl.DateTimeFormat, independent of the visitor's own timezone.
 */

const TZ = 'Asia/Kolkata'

const partsFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: TZ,
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
})

const labelFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: TZ,
  weekday: 'short',
  hour: 'numeric',
  minute: '2-digit',
})

/** Current IST time of day in decimal hours (0–24). */
export function istHoursNow(date = new Date()) {
  const parts = partsFormatter.formatToParts(date)
  const get = (type) => Number(parts.find((p) => p.type === type)?.value || 0)
  return (get('hour') % 24) + get('minute') / 60 + get('second') / 3600
}

/** "Wed, 9:42 pm" in IST. */
export function formatIst(date = new Date()) {
  return labelFormatter.format(date)
}

/** "6:00 pm" for a decimal IST hour (used for preview times). */
export function formatHours(hours) {
  const h = Math.floor(hours) % 24
  const m = Math.round((hours - Math.floor(hours)) * 60)
  const suffix = h >= 12 ? 'pm' : 'am'
  const h12 = h % 12 === 0 ? 12 : h % 12
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`
}

/** Environment stage names used by the HUD (matches the lighting keyframes). */
export function stageFor(hours) {
  if (hours >= 6 && hours < 9) return 'Morning'
  if (hours >= 9 && hours < 17) return 'Day'
  if (hours >= 17 && hours < 19) return 'Sunset'
  return 'Night'
}

export const STAGE_ICON = { Morning: '🌤️', Day: '☀️', Sunset: '🌇', Night: '🌙' }

/** Preview presets: null = Auto (live IST). */
export const TIME_PREVIEWS = [
  { id: 'auto', label: 'Auto', hours: null },
  { id: 'day', label: 'Day', hours: 12.5 },
  { id: 'sunset', label: 'Sunset', hours: 18.0 },
  { id: 'night', label: 'Night', hours: 21.5 },
]
