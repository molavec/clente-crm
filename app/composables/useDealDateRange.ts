// Período del tablero de deals, en la URL: ?range=last_30, ?range=custom&from=…&to=… y ?date=close.
// En la URL para que el link se pueda compartir y sobreviva a la recarga.

/** Período elegido, la fecha del deal por la que filtra y el filtro que resulta. */
export const useDealDateRange = () => {
  const route = useRoute()
  const router = useRouter()

  /** Cambia solo las claves dadas de la URL (undefined las quita); replace: no ensucia el historial. */
  const replaceQuery = (changes: Record<string, string | undefined>) => {
    const query = { ...route.query }
    for (const [key, value] of Object.entries(changes)) {
      if (value === undefined) delete query[key]
      else query[key] = value
    }
    router.replace({ query })
  }

  const range = computed<DateRangeValue>({
    get: (): DateRangeValue => {
      const preset = queryString(route.query.range)
      if (!isDateRangePreset(preset)) return { preset: 'all' }
      if (preset !== 'custom') return { preset }
      const from = queryString(route.query.from)
      const to = queryString(route.query.to)
      return isDay(from) && isDay(to) ? { preset, from, to } : { preset: 'all' }
    },
    set: (value) => {
      const custom = value.preset === 'custom'
      replaceQuery({
        range: value.preset === 'all' ? undefined : value.preset,
        from: custom ? value.from : undefined,
        to: custom ? value.to : undefined,
      })
    },
  })

  const field = computed<DateRangeField>({
    get: () => (queryString(route.query.date) === 'close' ? 'close' : 'created'),
    set: (value) => {
      // Los rangos futuros ("Próximos 30 días") solo existen para el cierre estimado
      const future = DATE_RANGE_PRESETS.find((p) => p.key === range.value.preset && 'future' in p)
      replaceQuery({
        date: value === 'close' ? 'close' : undefined,
        ...(value === 'created' && future ? { range: undefined } : {}),
      })
    },
  })

  /** Desde y hasta del período (null: no filtra). */
  const bounds = computed(() => resolveDateRange(range.value))

  /** ¿El deal cae en el período? undefined si no hay período elegido. */
  const matches = computed(() => {
    const limits = bounds.value
    if (!limits) return undefined
    const byClose = field.value === 'close'
    return (deal: BoardDeal) => isInDateRange(byClose ? deal.expectedCloseDate : deal.createdAt, limits)
  })

  return { range, field, bounds, matches }
}
