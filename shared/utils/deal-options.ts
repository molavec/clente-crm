// Opciones fijas de deals y empresas (clave guardada → texto visible).
import type { StageOutcome } from '../types/crm'

/**
 * Origen del lead. Es texto libre: estas son las sugerencias iniciales. Las claves (`referral`…) son los valores
 * que se guardaban antes de ser texto libre; se siguen mostrando con su nombre (ver `optionLabel`).
 */
export const DEAL_SOURCES = {
  referral: 'Referido',
  website: 'Sitio web',
  event: 'Evento',
  linkedin: 'LinkedIn',
  outbound: 'Prospección',
  other: 'Otro',
} as const

/** Tamaño de la empresa por cantidad de personas. */
export const COMPANY_SIZES = {
  '1-10': '1–10',
  '11-50': '11–50',
  '51-200': '51–200',
  '201-500': '201–500',
  '501-1000': '501–1000',
  '1000+': 'Más de 1000',
} as const

/**
 * Color de una etapa según su cierre (no se guarda en la base): Ganado en verde,
 * Perdido en rojo y las abiertas sin color propio.
 */
export function stageTone(outcome: StageOutcome) {
  return outcome === 'won' ? 'success' : outcome === 'lost' ? 'error' : null
}

/** Clase de badge de daisyUI para una etapa ('' en las abiertas: badge por defecto). */
export function stageBadgeClass(outcome: StageOutcome) {
  const tone = stageTone(outcome)
  return tone ? `badge-${tone}` : ''
}

/** Texto visible de una clave (DEAL_SOURCES, COMPANY_SIZES...); si no se conoce, la clave tal cual. */
export function optionLabel(map: Record<string, string>, key: string | null | undefined) {
  return key ? map[key] ?? key : null
}

/** Opciones para un <select> a partir de un mapa clave → texto. */
export function toOptions(map: Record<string, string>) {
  return Object.entries(map).map(([value, label]) => ({ value, label }))
}

/**
 * Días desde hoy hasta una fecha 'AAAA-MM-DD' (negativo si ya pasó).
 * Se compara en fechas locales, sin horas, para que "hoy" sea 0.
 */
export function daysUntil(isoDate: string, today = new Date()) {
  const [y, m, d] = isoDate.split('-').map(Number)
  const target = Date.UTC(y!, m! - 1, d!)
  const base = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())
  return Math.round((target - base) / 86_400_000)
}
