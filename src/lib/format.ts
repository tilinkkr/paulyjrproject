/** "2026-12-14" -> "Mon, Dec 14, 2026" (parsed as a local date: no timezone drift). */
export function formatDate(iso: string, style: 'short' | 'long' | 'tiny' = 'short'): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  if (!m) return ''
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  // "tiny": the phone top bar, "Tue, Dec 22" (no year)
  if (style === 'tiny') return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })
  return d.toLocaleDateString(undefined, {
    weekday: style === 'long' ? 'long' : 'short',
    month: style === 'long' ? 'long' : 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function mapsUrl(query: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`
}

/** "+91 98470 12345" -> "tel:+919847012345"; "" when there are no digits */
export function telUrl(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, '')
  return /\d/.test(digits) ? `tel:${digits}` : ''
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`
}
