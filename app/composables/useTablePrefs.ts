// Preferencias de un listado (columnas visibles, orden de columnas y orden de filas).
// Van en cookie para que el SSR ya pinte la tabla como el usuario la dejó.

import type { SortDir } from '~/utils/table'

export interface TablePrefs {
  /** Orden de las columnas (claves). Las columnas nuevas que no estén se agregan al final. */
  order: string[]
  /** Columnas ocultas (claves). */
  hidden: string[]
  sort: { key: string, dir: SortDir } | null
}

/** Preferencias de la tabla `key`, con las columnas por defecto si aún no hay. */
export const useTablePrefs = (key: string, defaults: () => Pick<TablePrefs, 'order' | 'hidden'>) => {
  const prefs = useCookie<TablePrefs>(`table-${key}`, {
    default: () => ({ ...defaults(), sort: null }),
    maxAge: 60 * 60 * 24 * 365,
  })

  /** Vuelve a las columnas por defecto y sin orden de filas. */
  const reset = () => {
    prefs.value = { ...defaults(), sort: null }
  }

  return { prefs, reset }
}
