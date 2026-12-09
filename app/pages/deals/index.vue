<script setup lang="ts">
// #############
// Composables
// #############
const route = useRoute()
const router = useRouter()
const toast = useToast()
const deals = useDeals()
const settings = useAppSettings()

// #############
// Estado reactivo
// #############
const viewMode = ref<'kanban' | 'list'>('kanban')
const filtersOpen = ref(false)
// En cookie para que el SSR ya lo pinte contraído o expandido
const headerCollapsed = useCookie<boolean>('board-header-collapsed', { default: () => false, maxAge: 60 * 60 * 24 * 365 })

// #############
// Carga de datos
// #############
const { data: pipelines } = await usePipelineList()

// Excepción al orden: este computed va antes de useBoard, que lo necesita para su URL.
// Pipeline del tablero: el de ?pipeline=<id> o, sin él, el por defecto de la configuración
const pipeline = computed(() => {
  const id = queryString(route.query.pipeline)
  return pipelines.value.find((p) => p.id === id) ?? (id ? null : defaultPipeline(pipelines.value, settings.value.deals.defaultPipelineId))
})

// useBoard usa deep: true porque el drag & drop modifica stage.deals por dentro
// Si el pipeline no existe se pide el UUID nulo (tablero vacío) en vez de todos los pipelines
const NO_PIPELINE = '00000000-0000-0000-0000-000000000000'
const { data: board, refresh, error } = await useBoard(() => pipeline.value?.id ?? NO_PIPELINE)
const { search, rules, activeView, activeRules, dirty, filtering, matches, resetRules } = await useListFilters(
  'deals',
  (d) => [d.title, d.contact?.name, d.company?.name],
)
const filterOptions = useFilterOptions(() => pipeline.value?.id)
// Período (?range=…): filtra por fecha de creación o de cierre estimado
const { range: dateRange, field: dateField, matches: matchesDate } = useDealDateRange()

useHead({ title: () => pipeline.value?.name ?? 'Pipeline' })

// #############
// Computed
// #############
/**
 * Filtro que reciben el tablero, la lista y las cifras: reglas y búsqueda, y el período
 * (sin ninguno de ellos, undefined). El tablero no se copia: cada vista oculta lo que no lo cumple.
 */
const dealFilter = computed(() => {
  const byRules = filtering.value ? matches.value : undefined
  const byDate = matchesDate.value
  if (byRules && byDate) return (deal: BoardDeal) => byDate(deal) && byRules(deal)
  return byRules ?? byDate
})

const totalCount = computed(() => board.value.reduce((n, s) => n + s.deals.length, 0))
const shownCount = computed(() => {
  const filter = dealFilter.value
  return filter ? board.value.reduce((n, s) => n + s.deals.filter(filter).length, 0) : totalCount.value
})

// El deal abierto vive en la URL (?deal=<id>): el link se puede compartir y "atrás" cierra el panel
const openDealId = computed(() => queryString(route.query.deal))

// #############
// Watchers
// #############
// Si la vista trae filtros, la fila de filtros se abre para mostrarlos
watch(() => activeRules.value.length, (n) => {
  if (n) filtersOpen.value = true
}, { immediate: true })

// #############
// Event handlers
// #############
const openDeal = (id: string) => {
  router.push({ query: { ...route.query, deal: id } })
}

const closeDeal = () => {
  const { deal: _deal, ...rest } = route.query
  router.push({ query: rest })
}

const handleMove = async ({ deal, stageId, position, stageChanged }: { deal: BoardDeal, stageId: string, position: number, stageChanged: boolean }) => {
  try {
    await deals.move(deal.id, stageId, position, { stageChanged })
  } catch {
    // Revierte la actualización optimista recargando el estado real
    toast.error('No se pudo mover la tarjeta; se restauró el tablero.')
    await refresh()
  }
}
</script>

<template>
  <div>
    <header class="board-header header-glow">
      <div class="header-row">
        <div class="title">
          <h1 class="text-2xl font-bold truncate">
            {{ pipeline?.name ?? 'Pipeline' }}
            <span v-if="activeView.id !== DEFAULT_VIEWS.deals[0]!.id" class="view-name">· {{ activeView.name }}</span>
          </h1>
          <NuxtLink
            v-if="pipeline"
            :to="`/pipelines/${pipeline.id}`"
            class="btn btn-ghost btn-square btn-sm opacity-60 hover:opacity-100"
            title="Configurar pipeline"
            aria-label="Configurar pipeline"
          >
            <IconSettings class="text-[1.1rem]" />
          </NuxtLink>
        </div>
        <div v-if="pipeline && board.length" class="actions">
          <AppDateRangePicker
            v-model="dateRange"
            v-model:field="dateField"
            :fields="DATE_RANGE_FIELDS"
            :future="dateField === 'close'"
          />
          <div class="join" role="group" aria-label="Vista">
            <button
              type="button"
              class="btn btn-sm btn-square join-item"
              :class="viewMode === 'kanban' ? 'btn-primary' : 'btn-ghost'"
              title="Tablero Kanban"
              aria-label="Tablero Kanban"
              :aria-pressed="viewMode === 'kanban'"
              @click="viewMode = 'kanban'"
            >
              <IconDeals class="text-[1.1rem]" />
            </button>
            <button
              type="button"
              class="btn btn-sm btn-square join-item"
              :class="viewMode === 'list' ? 'btn-primary' : 'btn-ghost'"
              title="Vista lista"
              aria-label="Vista lista"
              :aria-pressed="viewMode === 'list'"
              @click="viewMode = 'list'"
            >
              <IconList class="text-[1.1rem]" />
            </button>
          </div>
          <NuxtLink :to="{ path: '/deals/new', query: { pipeline: pipeline.id } }" class="btn btn-sm btn-primary">
            <IconPlus /> Nuevo deal
          </NuxtLink>
          <button
            type="button"
            class="btn btn-sm btn-ghost btn-square collapse-btn"
            :class="{ 'is-collapsed': headerCollapsed }"
            :title="headerCollapsed ? 'Expandir' : 'Contraer'"
            :aria-label="headerCollapsed ? 'Expandir encabezado' : 'Contraer encabezado'"
            :aria-expanded="!headerCollapsed"
            @click="headerCollapsed = !headerCollapsed"
          >
            <IconChevronLeft />
          </button>
        </div>
      </div>

      <div v-if="pipeline && board.length && !headerCollapsed" class="header-row">
        <DealBoardStats :stages="board" :matches="dealFilter" />
        <div class="toolbar">
          <span v-if="dealFilter" class="count">{{ shownCount }} de {{ totalCount }} deals</span>
          <button
            type="button"
            class="btn btn-sm"
            :class="filtersOpen ? 'btn-active' : 'btn-ghost'"
            :aria-pressed="filtersOpen"
            aria-controls="board-filters"
            @click="filtersOpen = !filtersOpen"
          >
            <IconFilter /> Filtros
            <span v-if="activeRules.length" class="badge badge-primary badge-xs">{{ activeRules.length }}</span>
          </button>
          <AppListToolbar
            hide-filters
            v-model:search="search"
            v-model:rules="rules"
            resource="deals"
            :active-view="activeView"
            :active-rules="activeRules"
            :dirty="dirty"
            :pipeline-id="pipeline.id"
            placeholder="Buscar por título, contacto o empresa"
            @reset="resetRules"
          />
        </div>
      </div>

      <div v-if="pipeline && board.length && filtersOpen && !headerCollapsed" id="board-filters" class="filters-row">
        <AppFilterBar v-model="rules" inline :fields="FILTER_FIELDS.deals" :options="filterOptions" class="filters" />
        <AppViewActions
          v-if="dirty"
          resource="deals"
          :active-view="activeView"
          :active-rules="activeRules"
          :pipeline-id="pipeline.id"
          @reset="resetRules"
        />
      </div>
    </header>

    <div v-if="error" class="alert alert-error">
      No se pudo cargar el tablero. ¿Está la base de datos levantada (<code>pnpm db:up</code>)?
    </div>
    <div v-else-if="!pipeline" class="alert">
      {{ pipelines.length ? 'El pipeline no existe.' : 'No hay pipelines. Ejecuta pnpm db:seed para crear el pipeline principal.' }}
    </div>
    <div v-else-if="!board.length" class="alert">
      Este pipeline no tiene etapas. <NuxtLink :to="`/pipelines/${pipeline.id}`" class="link">Configúralas</NuxtLink>.
    </div>
    <template v-else>
      <template v-if="viewMode === 'kanban'">
        <DealKanban :stages="board" :matches="dealFilter" @move="handleMove" @open="openDeal" />
      </template>
      <DealTable v-else :stages="board" :matches="dealFilter" @open="openDeal" />
    </template>

    <DealDrawer :deal-id="openDealId" :stages="board" @close="closeDeal" @changed="refresh()" />
  </div>
</template>

<style scoped>
.board-header {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  margin-bottom: 1.5rem;
  padding: 1rem 1.25rem;
  border-radius: var(--radius-box);
  border: 1px solid var(--color-base-300);
}

.header-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem 1.5rem;
}

.title,
.toolbar,
.actions {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-width: 0;
}

/* Solo el ancho de su contenido y empujado a la derecha (AppListToolbar crece con flex: 1) */
.toolbar {
  flex: 0 1 auto;
  flex-wrap: wrap;
  justify-content: flex-end;
  margin-left: auto;
}

/* Con el contenedor al ancho del contenido, el 100% del buscador no tiene referencia */
.toolbar :deep(.search) {
  width: 18rem;
}

/* Chevron hacia arriba expandido y hacia abajo contraído */
.collapse-btn svg {
  transform: rotate(90deg);
  transition: transform 200ms ease;
}

.collapse-btn.is-collapsed svg {
  transform: rotate(-90deg);
}

.filters {
  flex: 1;
  min-width: 0;
}

.filters-row {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.5rem 1rem;
  padding-top: 0.75rem;
  border-top: 1px solid color-mix(in oklab, var(--color-base-content) 10%, transparent);
}

.count {
  font-size: 0.8125rem;
  opacity: 0.6;
  white-space: nowrap;
}
</style>
