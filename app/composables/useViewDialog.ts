// Diálogo global para crear o editar una vista (lo muestra <AppViewDialog> desde el layout).

export interface ViewDialogState {
  resource: ViewResource
  /** Vista guardada a editar; sin ella se crea una nueva. */
  view: ListView | null
  /** Reglas con que abre (las del listado al "Guardar como vista"). */
  rules: FilterRule[]
  /** Pipeline del tablero: para ofrecer sus etapas y volver a él al guardar. */
  pipelineId: string | null
}

/** Ruta del listado de cada recurso. */
export const VIEW_RESOURCE_PATHS: Record<ViewResource, string> = {
  deals: '/deals',
  contacts: '/contacts',
  companies: '/companies',
}

/** Link a un listado con una vista aplicada (en Deals conserva el pipeline). */
export const viewLink = (resource: ViewResource, viewId: string, pipelineId?: string | null) => ({
  path: VIEW_RESOURCE_PATHS[resource],
  query: { ...(resource === 'deals' && pipelineId ? { pipeline: pipelineId } : {}), view: viewId },
})

export const useViewDialog = () => {
  const state = useState<ViewDialogState | null>('view-dialog', () => null)

  const openViewDialog = (options: Partial<ViewDialogState> & { resource: ViewResource }) => {
    state.value = { view: null, pipelineId: null, ...options, rules: (options.rules ?? options.view?.filters ?? []).map((r) => ({ ...r })) }
  }

  const closeViewDialog = () => {
    state.value = null
  }

  return { state, openViewDialog, closeViewDialog }
}
