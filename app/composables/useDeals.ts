// Deals: tablero, ficha, actividad, etapas y responsables, y las acciones sobre ellos.

/**
 * Tablero: etapas con sus deals, de un pipeline (o de todos si no se indica).
 * deep: el drag & drop modifica las listas por dentro.
 * El color de cada etapa se calcula una vez, al llegar (la API no lo envía).
 */
export const useBoard = (pipelineId: MaybeRefOrGetter<string | undefined> = undefined, options: LoadOptions = {}) =>
  useFetch<BoardStage[]>('/api/board', {
    ...options,
    query: { pipelineId: computed(() => toValue(pipelineId)) },
    transform: withStageColors,
    deep: true,
    default: () => [],
  })

/** Ficha de un deal (con etapa, responsable y contactos). */
export const useDeal = (id: MaybeRefOrGetter<string | null>, options: LoadOptions = {}) =>
  useFetch<DealDetail>(() => `/api/deals/${toValue(id)}`, options)

/** Historial de un deal. */
export const useDealActivities = (dealId: MaybeRefOrGetter<string>) =>
  useFetch<Activity[]>(() => `/api/deals/${toValue(dealId)}/activities`, { default: () => [] })

/** Etapas en orden, de un pipeline (o de todos si no se indica), con su color. */
export const useStages = (pipelineId: MaybeRefOrGetter<string | undefined> = undefined, options: LoadOptions = {}) =>
  useFetch<ColoredStage[]>('/api/stages', {
    ...options,
    query: { pipelineId: computed(() => toValue(pipelineId)) },
    transform: withStageColors,
    default: () => [],
  })

/** Todos los deals en forma liviana (para elegir uno, p. ej. al vincular un contacto). */
export const useDealOptions = (options: LoadOptions = {}) =>
  useFetch<DealOption[]>('/api/deals', { ...options, default: () => [] })

/** Orígenes de lead para sugerir en el campo (texto libre): los ya usados y los iniciales. */
export const useDealSources = () => useFetch<string[]>('/api/deals/sources', { key: 'deal-sources', default: () => [] })

/** Personas que pueden ser responsables de un deal. */
export const useUsers = () => useFetch<UserRef[]>('/api/users', { default: () => [] })

/** Tras crear, editar, mover o borrar un deal cambian las cifras de los pipelines del menú lateral. */
const withPipelineRefresh = async <T>(request: Promise<T>) => {
  const result = await request
  refreshPipelineList()
  return result
}

/**
 * Acciones sobre deals.
 * 'as string': Nitro confunde /api/deals/${id} con /api/deals/move (solo PATCH) al tipar la respuesta.
 */
export const useDeals = () => ({
  create: (body: Payload) => withPipelineRefresh($fetch('/api/deals', { method: 'POST', body })),
  update: (id: string, body: Payload) => withPipelineRefresh($fetch(`/api/deals/${id}` as string, { method: 'PATCH', body })),
  remove: (id: string) => withPipelineRefresh($fetch(`/api/deals/${id}` as string, { method: 'DELETE' })),
  /** Reordenar dentro de la misma etapa (`stageChanged: false`) no cambia las cifras del menú lateral. */
  move: (dealId: string, stageId: string, position?: number, { stageChanged = true } = {}) => {
    const request = $fetch('/api/deals/move', { method: 'PATCH', body: { dealId, stageId, position } })
    return stageChanged ? withPipelineRefresh(request) : request
  },
  addContact: (dealId: string, contactId: string) =>
    $fetch(`/api/deals/${dealId}/contacts`, { method: 'POST', body: { contactId } }),
  removeContact: (dealId: string, contactId: string) =>
    $fetch(`/api/deals/${dealId}/contacts/${contactId}`, { method: 'DELETE' }),
  setPrimaryContact: (dealId: string, contactId: string) =>
    $fetch(`/api/deals/${dealId}/contacts/${contactId}`, { method: 'PATCH', body: { isPrimary: true } }),
})
