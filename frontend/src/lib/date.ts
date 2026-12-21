/** The backend runs in UTC but sends no time zone, so add it before parsing. */
export function parseApiDate(value: string) {
  return new Date(/(Z|[+-]\d{2}:?\d{2})$/.test(value) ? value : `${value}Z`)
}

export function formatDate(value: string) {
  const date = parseApiDate(value)
  if (Number.isNaN(date.getTime())) return 'Unknown date'
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}
