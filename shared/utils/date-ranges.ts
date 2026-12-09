// Rangos de fechas del selector de período (tablero de deals): los típicos y uno personalizado.
// Las fechas son días locales 'AAAA-MM-DD' y los rangos incluyen ambos extremos.

export const DATE_RANGE_PRESETS = [
  { key: 'all', label: 'Todo el período' },
  { key: 'today', label: 'Hoy' },
  { key: 'this_week', label: 'Esta semana' },
  { key: 'last_7', label: 'Últimos 7 días' },
  { key: 'last_30', label: 'Últimos 30 días' },
  { key: 'last_90', label: 'Últimos 90 días' },
  { key: 'this_month', label: 'Este mes' },
  { key: 'last_month', label: 'Mes pasado' },
  { key: 'this_quarter', label: 'Este trimestre' },
  { key: 'this_year', label: 'Este año' },
  // Solo tienen sentido para fechas futuras (cierre estimado)
  { key: 'next_30', label: 'Próximos 30 días', future: true },
  { key: 'next_90', label: 'Próximos 90 días', future: true },
  { key: 'custom', label: 'Personalizado' },
] as const

export type DateRangePreset = (typeof DATE_RANGE_PRESETS)[number]['key']

/** Período elegido: un rango típico, o 'custom' con sus extremos. */
export interface DateRangeValue {
  preset: DateRangePreset
  from?: string
  to?: string
}

/** Fecha del deal por la que se filtra. */
export const DATE_RANGE_FIELDS = [
  { key: 'created', label: 'Creación' },
  { key: 'close', label: 'Cierre estimado' },
] as const

export type DateRangeField = (typeof DATE_RANGE_FIELDS)[number]['key']

export const isDateRangePreset = (key: unknown): key is DateRangePreset =>
  DATE_RANGE_PRESETS.some((p) => p.key === key)

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/

export const isDay = (value: unknown): value is string => typeof value === 'string' && DAY_RE.test(value)

/** 'AAAA-MM-DD' local de una fecha. */
export const dayOf = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

/** 'AAAA-MM-DD' local de una fecha ISO (o la misma si ya es solo fecha). */
export const toLocalDay = (iso: string) => (DAY_RE.test(iso) ? iso : dayOf(new Date(iso)))

/** Desde y hasta (inclusive) del período; null si no limita (todo el período o personalizado incompleto). */
export const resolveDateRange = (range: DateRangeValue, today = new Date(), weekStart: 'monday' | 'sunday' = 'monday'): { from: string, to: string } | null => {
  const y = today.getFullYear()
  const m = today.getMonth()
  const d = today.getDate()
  const at = (year: number, month: number, day: number) => dayOf(new Date(year, month, day))
  const todayKey = at(y, m, d)

  switch (range.preset) {
    case 'all': return null
    case 'today': return { from: todayKey, to: todayKey }
    case 'this_week': {
      // La semana empieza el lunes o el domingo (configuración regional)
      const sinceStart = weekStart === 'monday' ? (today.getDay() + 6) % 7 : today.getDay()
      return { from: at(y, m, d - sinceStart), to: at(y, m, d - sinceStart + 6) }
    }
    case 'last_7': return { from: at(y, m, d - 6), to: todayKey }
    case 'last_30': return { from: at(y, m, d - 29), to: todayKey }
    case 'last_90': return { from: at(y, m, d - 89), to: todayKey }
    case 'this_month': return { from: at(y, m, 1), to: at(y, m + 1, 0) }
    case 'last_month': return { from: at(y, m - 1, 1), to: at(y, m, 0) }
    case 'this_quarter': {
      const first = m - (m % 3)
      return { from: at(y, first, 1), to: at(y, first + 3, 0) }
    }
    case 'this_year': return { from: at(y, 0, 1), to: at(y, 11, 31) }
    case 'next_30': return { from: todayKey, to: at(y, m, d + 29) }
    case 'next_90': return { from: todayKey, to: at(y, m, d + 89) }
    case 'custom':
      return isDay(range.from) && isDay(range.to) ? { from: range.from, to: range.to } : null
  }
}

/** ¿La fecha cae en el rango? Sin fecha, no cae. */
export const isInDateRange = (iso: string | null | undefined, range: { from: string, to: string }) => {
  if (!iso) return false
  const day = toLocalDay(iso)
  return day >= range.from && day <= range.to
}
