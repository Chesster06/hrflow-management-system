const malaysiaTimeZone = 'Asia/Kuala_Lumpur'
const malaysiaDateFormatter = new Intl.DateTimeFormat('sv-SE', { timeZone: malaysiaTimeZone })
const malaysiaTimestampFormatter = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium', timeStyle: 'medium', timeZone: malaysiaTimeZone,
})

function parseSqliteTimestamp(value: string) {
  return new Date(value.includes('T') ? value : value.replace(' ', 'T') + 'Z')
}

export function malaysiaToday(now = new Date()) {
  return malaysiaDateFormatter.format(now)
}

export function formatMalaysiaTimestamp(value?: string) {
  if (!value) return ''
  const date = parseSqliteTimestamp(value)
  return Number.isNaN(date.getTime()) ? '' : malaysiaTimestampFormatter.format(date)
}
