// Pipelines (embudos) y sus etapas: listado, configuración y acciones.

/** Clave del listado: el menú lateral la comparte; las acciones de usePipelines y useDeals lo recargan. */
const PIPELINES_KEY = 'pipelines'

/** Pipelines en orden (menú lateral, tablero, selectores). */
export const usePipelineList = () =>
  useFetch<PipelineRow[]>('/api/pipelines', { key: PIPELINES_KEY, default: () => [] })

/** Recarga el listado compartido (p. ej. el menú lateral tras crear o renombrar). */
export const refreshPipelineList = () => refreshNuxtData(PIPELINES_KEY)

/** Un pipeline con sus etapas (vista de configuración). */
export const usePipeline = (id: MaybeRefOrGetter<string>) =>
  useFetch<PipelineDetail>(() => `/api/pipelines/${toValue(id)}`)

/** Crear, renombrar o borrar un pipeline cambia el menú lateral: lo recarga antes de terminar. */
const withListRefresh = async <T>(request: Promise<T>) => {
  const result = await request
  await refreshPipelineList()
  return result
}

/** Acciones sobre pipelines y sus etapas. */
export const usePipelines = () => ({
  /** Sin nombre: "Nuevo pipeline" (numerado si se repite), con las etapas por defecto. */
  create: (name?: string) => withListRefresh($fetch<PipelineDetail>('/api/pipelines', { method: 'POST', body: { name } })),
  update: (id: string, body: { name: string }) => withListRefresh($fetch(`/api/pipelines/${id}` as string, { method: 'PATCH', body })),
  remove: (id: string) => withListRefresh($fetch(`/api/pipelines/${id}` as string, { method: 'DELETE' })),
  addStage: (pipelineId: string, body: { name: string }) =>
    $fetch<PipelineDetail>(`/api/pipelines/${pipelineId}/stages`, { method: 'POST', body }),
  /** Orden de las etapas abiertas (las de cierre quedan al final). */
  reorderStages: (pipelineId: string, stageIds: string[]) =>
    $fetch<PipelineDetail>(`/api/pipelines/${pipelineId}/stages/order`, { method: 'PUT', body: { stageIds } }),
  updateStage: (id: string, body: { name?: string, probability?: number }) =>
    $fetch(`/api/stages/${id}` as string, { method: 'PATCH', body }),
  removeStage: (id: string) => $fetch(`/api/stages/${id}` as string, { method: 'DELETE' }),
})
