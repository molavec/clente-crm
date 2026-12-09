// Estado de filtros de un listado: la vista activa (?view=<id>), sus reglas editables y la búsqueda.

/** Filas de cada recurso, tal como se filtran. */
interface ResourceRows {
  deals: BoardDeal
  contacts: ContactRow
  companies: CompanyRow
}

/**
 * Vista activa y filtros de un listado. Las reglas parten de las de la vista y se
 * pueden cambiar sin guardar (`dirty`); al cambiar de vista vuelven a las suyas.
 * `searchText` da los textos de una fila en los que busca el buscador.
 */
export const useListFilters = async <R extends ViewResource>(
  resource: R,
  searchText: (row: ResourceRows[R]) => (string | null | undefined)[],
) => {
  type Row = ResourceRows[R]

  // Composables antes del primer await: después se pierde el contexto de Nuxt
  const route = useRoute()
  const viewList = useViewList()
  const meRequest = useMe()
  const [{ data: saved }, { data: me }] = await Promise.all([viewList, meRequest])

  const search = ref('')
  const rules = ref<FilterRule[]>([])

  /** Por defecto primero (no editables), luego las del usuario. */
  const views = computed(() => viewsOf(resource, saved.value))
  const activeView = computed(() => findActiveView(views.value, queryString(route.query.view)))

  // Al cambiar de vista (o al guardarla) las reglas vuelven a las de la vista
  watch(() => activeView.value, (view) => {
    rules.value = view.filters.map((r) => ({ ...r }))
  }, { immediate: true })

  const ctx = computed<FilterContext>(() => ({ userId: me.value?.id ?? null }))

  const fields = FILTER_FIELDS[resource] as Record<string, FilterField<Row>>

  /** Reglas que ya se pueden aplicar (las incompletas se ignoran mientras se editan). */
  const activeRules = computed(() =>
    rules.value.filter((r) => fields[r.field] && isRuleComplete(r, fields[r.field]!.type)),
  )

  const dirty = computed(() => !sameRules(activeRules.value, activeView.value.filters))

  /** ¿Hay algo que filtrar? (reglas o búsqueda). */
  const filtering = computed(() => activeRules.value.length > 0 || search.value.trim() !== '')

  /** ¿La fila cumple las reglas activas y la búsqueda? Cambia (es otra función) al cambiar los filtros. */
  const matches = computed(() => {
    const rules = activeRules.value
    const query = search.value
    const context = ctx.value
    return (row: Row) => matchesRules(row, rules, fields, context) && matchesSearch(query, searchText(row))
  })

  /** Las filas que pasan los filtros (la misma lista si no hay nada que filtrar). */
  const filter = (rows: Row[]) => (filtering.value ? rows.filter(matches.value) : rows)

  const resetRules = () => {
    rules.value = activeView.value.filters.map((r) => ({ ...r }))
  }

  return { search, rules, views, activeView, activeRules, dirty, filtering, matches, filter, resetRules }
}
