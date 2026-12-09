const currency = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 })

export function formatMoney(value: number) {
  return currency.format(value)
}

const relative = new Intl.RelativeTimeFormat('es', { numeric: 'auto' })
const dateTime = new Intl.DateTimeFormat('es-CL', { dateStyle: 'medium', timeStyle: 'short' })

/** "hace 5 minutos", "ayer"… Para fechas de más de una semana, fecha completa. */
export function formatRelative(iso: string) {
  const seconds = Math.round((new Date(iso).getTime() - Date.now()) / 1000)
  const abs = Math.abs(seconds)
  if (abs < 60) return relative.format(seconds, 'second')
  if (abs < 3600) return relative.format(Math.round(seconds / 60), 'minute')
  if (abs < 86400) return relative.format(Math.round(seconds / 3600), 'hour')
  if (abs < 7 * 86400) return relative.format(Math.round(seconds / 86400), 'day')
  return dateTime.format(new Date(iso))
}

export function formatDateTime(iso: string) {
  return dateTime.format(new Date(iso))
}

/** Mensaje legible de un error de $fetch. */
export function getErrorMessage(e: unknown, fallback = 'Ocurrió un error') {
  const err = e as {
    data?: { statusMessage?: string }
    statusMessage?: string
  }
  // El servidor (parseWith) pone el primer error de validación en statusMessage
  return err?.data?.statusMessage
    ?? err?.statusMessage
    ?? fallback
}

const compactMoney = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', notation: 'compact', maximumFractionDigits: 1 })

/** "$1,2 M": para cifras destacadas (el valor completo va en el title). */
export function formatCompactMoney(value: number) {
  return compactMoney.format(value)
}

/** Iniciales para avatares y logos: "María José Soto" → "MJ". */
export function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()
}

const shortDate = new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'short', year: 'numeric' })
const monthYear = new Intl.DateTimeFormat('es-CL', { month: 'short', year: 'numeric' })

/** Fecha corta: "8 dic 2026". Acepta ISO completo o 'AAAA-MM-DD' (como fecha local, sin desfase de zona). */
export function formatShortDate(iso: string | null | undefined) {
  if (!iso) return null
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  return shortDate.format(new Date(y!, m! - 1, d!))
}

/** "dic 2026" (p. ej. "cliente desde"). */
export function formatMonthYear(iso: string) {
  return monthYear.format(new Date(iso))
}

/** Suma de los valores de una lista de deals. */
export function sumValues(deals: { value: number }[]) {
  return deals.reduce((sum, deal) => sum + deal.value, 0)
}

/**
 * Cierre estimado de un deal ('AAAA-MM-DD'): días restantes ("44 días",
 * "Mañana", "Hoy" o "Vencido") y la fecha corta. null si no hay fecha.
 */
export function describeClose(isoDate: string | null) {
  if (!isoDate) return null
  const days = daysUntil(isoDate)
  const label = days > 1 ? `${days} días` : days === 1 ? 'Mañana' : days === 0 ? 'Hoy' : 'Vencido'
  return { label, overdue: days < 0, date: formatShortDate(isoDate)! }
}

const dayMonth = new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'short' })

/**
 * "3 de dic – 15 de dic de 2026", "28 de dic de 2025 – 4 de ene de 2026" (días 'AAAA-MM-DD',
 * extremos incluidos). Sin formatRange: Node y el navegador lo separan con espacios distintos
 * y el texto no coincidiría al hidratar.
 */
export function formatDateRange(from: string, to: string) {
  const toDate = (day: string) => {
    const [y, m, d] = day.split('-').map(Number)
    return new Date(y!, m! - 1, d!)
  }
  if (from === to) return shortDate.format(toDate(from))
  const start = from.slice(0, 4) === to.slice(0, 4) ? dayMonth.format(toDate(from)) : shortDate.format(toDate(from))
  return `${start} – ${shortDate.format(toDate(to))}`
}
