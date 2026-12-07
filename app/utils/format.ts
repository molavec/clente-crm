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
