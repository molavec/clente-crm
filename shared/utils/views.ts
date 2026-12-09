// Vistas de los listados: un conjunto de filtros con nombre.
// Las de este archivo son las vistas por defecto: viven en el código, así que no se
// pueden borrar ni editar. Las que crea el usuario van en la tabla saved_views.

import type { FilterRule, ViewResource } from './filters'

export interface ListView {
  id: string
  resource: ViewResource
  name: string
  filters: FilterRule[]
  /** true: vista por defecto (no se edita ni se borra). */
  builtIn: boolean
}

const builtIn = (resource: ViewResource, id: string, name: string, filters: FilterRule[] = []): ListView =>
  ({ id: `${resource}-${id}`, resource, name, filters, builtIn: true })

const OPEN: FilterRule = { field: 'status', op: 'is', value: 'open' }

export const DEFAULT_VIEWS: Record<ViewResource, ListView[]> = {
  deals: [
    builtIn('deals', 'all', 'Todos'),
    builtIn('deals', 'mine', 'Mis deals', [{ field: 'owner', op: 'me' }]),
    builtIn('deals', 'closing', 'Cierran este mes', [OPEN, { field: 'close', op: 'this_month' }]),
    builtIn('deals', 'overdue', 'Cierre vencido', [OPEN, { field: 'close', op: 'overdue' }]),
    builtIn('deals', 'stale', 'Sin cambios en 7 días', [OPEN, { field: 'updated', op: 'older_than_days', value: 7 }]),
  ],
  contacts: [
    builtIn('contacts', 'all', 'Todos'),
    builtIn('contacts', 'recent', 'Agregados esta semana', [{ field: 'created', op: 'last_days', value: 7 }]),
    builtIn('contacts', 'no-company', 'Sin empresa', [{ field: 'company', op: 'empty' }]),
  ],
  companies: [
    builtIn('companies', 'all', 'Todas'),
    builtIn('companies', 'with-deals', 'Con deals', [{ field: 'deals', op: 'gte', value: 1 }]),
    builtIn('companies', 'no-contacts', 'Sin contactos', [{ field: 'contacts', op: 'lte', value: 0 }]),
  ],
}

/** ¿Mismas reglas? (para saber si los filtros de un listado se apartaron de su vista). */
export const sameRules = (a: FilterRule[], b: FilterRule[]) =>
  a.length === b.length && a.every((r, i) => {
    const o = b[i]!
    return r.field === o.field && r.op === o.op && (r.value ?? null) === (o.value ?? null)
  })

/** Vistas de un listado: las por defecto primero (no editables), luego las guardadas del usuario. */
export const viewsOf = (resource: ViewResource, saved: ListView[]) =>
  [...DEFAULT_VIEWS[resource], ...saved.filter((v) => v.resource === resource)]

/** Vista aplicada según ?view=<id>; sin ella (o si ya no existe), la primera. */
export const findActiveView = (views: ListView[], id: string | null) =>
  views.find((v) => v.id === id) ?? views[0]!
