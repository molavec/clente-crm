// Columnas y orden de filas de AppDataTable.

/** Valor de una celda para mostrar u ordenar (null va siempre al final). */
export type CellValue = string | number | null | undefined

export interface TableColumn<T> {
  /** Clave estable: se guarda en las preferencias de la tabla. */
  key: string
  label: string
  /** Valor de la celda: texto por defecto (sin slot) y criterio de orden. */
  value: (row: T) => CellValue
  /** Criterio de orden distinto del valor mostrado (p. ej. fecha ISO en vez de texto). */
  sortValue?: (row: T) => CellValue
  /** false: el encabezado no ordena. */
  sortable?: boolean
  align?: 'left' | 'right'
  /** Números y montos en fuente monoespaciada. */
  mono?: boolean
  /** Oculta por defecto (se puede mostrar desde el menú Columnas). */
  hidden?: boolean
}

export type SortDir = 'asc' | 'desc'

const collator = new Intl.Collator('es', { numeric: true, sensitivity: 'base' })

/** Compara dos valores de celda; los vacíos (null, undefined, '') quedan al final en ambos sentidos. */
export const compareCells = (a: CellValue, b: CellValue, dir: SortDir) => {
  const emptyA = a === null || a === undefined || a === ''
  const emptyB = b === null || b === undefined || b === ''
  if (emptyA || emptyB) return emptyA === emptyB ? 0 : emptyA ? 1 : -1
  const result = typeof a === 'number' && typeof b === 'number' ? a - b : collator.compare(String(a), String(b))
  return dir === 'asc' ? result : -result
}

const shortDate = new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'short', year: 'numeric' })

/** Fecha corta para celdas: "8 dic 2026". Acepta ISO completo o 'AAAA-MM-DD'. */
export const formatShortDate = (iso: string | null | undefined) => {
  if (!iso) return null
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  return shortDate.format(new Date(y!, m! - 1, d!))
}
