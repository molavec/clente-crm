// Estado de filtros de un listado: la vista activa (?view=<id>), sus reglas editables y la búsqueda.

/**
 * Vista activa y filtros de un listado. Las reglas parten de las de la vista y se
 * pueden cambiar sin guardar (`dirty`); al cambiar de vista vuelven a las suyas.
 */
export const useListFilters = async (resource: ViewResource) => {
  // Composables antes del primer await: después se pierde el contexto de Nuxt
  const route = useRoute()
  const viewList = useViewList()
  const meRequest = useMe()
  const [{ data: saved }, { data: me }] = await Promise.all([viewList, meRequest])

  const search = ref('')
  const rules = ref<FilterRule[]>([])

  /** Por defecto primero (no editables), luego las del usuario. */
  const views = computed(() => [...DEFAULT_VIEWS[resource], ...saved.value.filter((v) => v.resource === resource)])

  const activeView = computed(() => {
    const id = typeof route.query.view === 'string' ? route.query.view : null
    return views.value.find((v) => v.id === id) ?? DEFAULT_VIEWS[resource][0]!
  })

  // Al cambiar de vista (o al guardarla) las reglas vuelven a las de la vista
  watch(() => activeView.value, (view) => {
    rules.value = view.filters.map((r) => ({ ...r }))
  }, { immediate: true })

  const ctx = computed<FilterContext>(() => ({ userId: me.value?.id ?? null }))

  const fields = FILTER_FIELDS[resource]

  /** Reglas que ya se pueden aplicar (las incompletas se ignoran mientras se editan). */
  const activeRules = computed(() =>
    rules.value.filter((r) => fields[r.field] && isRuleComplete(r, fields[r.field]!.type)),
  )

  const dirty = computed(() => !sameRules(activeRules.value, activeView.value.filters))

  /** ¿Hay algo que filtrar? (reglas o búsqueda). */
  const filtering = computed(() => activeRules.value.length > 0 || search.value.trim() !== '')

  const resetRules = () => {
    rules.value = activeView.value.filters.map((r) => ({ ...r }))
  }

  return { search, rules, views, activeView, activeRules, ctx, dirty, filtering, resetRules }
}
