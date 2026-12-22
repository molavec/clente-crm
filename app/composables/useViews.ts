// Vistas de los listados (filtros con nombre): las por defecto (código) y las guardadas por el usuario.

/** Clave del listado de vistas guardadas: el panel lateral y los listados la comparten. */
const VIEWS_KEY = 'views'

/** Vistas guardadas del usuario (de todos los listados). */
export const useViewList = () =>
  useFetch<ListView[]>('/api/views', { key: VIEWS_KEY, default: () => [] })

/** Recarga las vistas guardadas (tras crear, editar o borrar). */
export const refreshViewList = () => refreshNuxtData(VIEWS_KEY)

/** Usuario actual (filtro "Mis deals"). */
export const useMe = () => useFetch<UserRef & { hasPassword: boolean }>('/api/me', { key: 'me' })

/** Acciones sobre vistas guardadas; recargan el listado compartido. */
export const useViews = () => ({
  create: async (body: { resource: ViewResource, name: string, filters: FilterRule[] }) => {
    const view = await $fetch<ListView>('/api/views', { method: 'POST', body })
    await refreshViewList()
    return view
  },
  update: async (id: string, body: { name?: string, filters?: FilterRule[] }) => {
    const view = await $fetch<ListView>(`/api/views/${id}` as string, { method: 'PATCH', body })
    await refreshViewList()
    return view
  },
  remove: async (id: string) => {
    await $fetch(`/api/views/${id}` as string, { method: 'DELETE' })
    await refreshViewList()
  },
})

/**
 * Opciones que los filtros solo conocen en tiempo de ejecución: nombres de etapa
 * (del pipeline indicado o de todos, sin repetir) y usuarios responsables.
 */
export const useFilterOptions = (pipelineId: MaybeRefOrGetter<string | null | undefined> = undefined) => {
  const { data: stages } = useStages(() => toValue(pipelineId) ?? undefined)
  const { data: users } = useUsers()

  return computed<Record<'stages' | 'users', FilterOption[]>>(() => ({
    stages: [...new Set(stages.value.map((s) => s.name))].map((name) => ({ value: name, label: name })),
    users: users.value.map((u) => ({ value: u.id, label: u.name })),
  }))
}
