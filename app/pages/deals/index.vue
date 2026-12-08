<script setup lang="ts">
// #############
// Composables
// #############
const route = useRoute()
const router = useRouter()
const toast = useToast()
const deals = useDeals()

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
// Pipeline del tablero: el de ?pipeline=<id> o, sin él, el primero
const pipeline = computed(() => {
  const id = typeof route.query.pipeline === 'string' ? route.query.pipeline : null
  return pipelines.value.find((p) => p.id === id) ?? (id ? null : pipelines.value[0] ?? null)
})

// useBoard usa deep: true porque el drag & drop modifica stage.deals por dentro
// Si el pipeline no existe se pide el UUID nulo (tablero vacío) en vez de todos los pipelines
const NO_PIPELINE = '00000000-0000-0000-0000-000000000000'
const { data: board, refresh, error } = await useBoard(() => pipeline.value?.id ?? NO_PIPELINE)
const { search, rules, activeView, activeRules, ctx, dirty, filtering, resetRules } = await useListFilters('deals')
const filterOptions = useFilterOptions(() => pipeline.value?.id)

useHead({ title: () => pipeline.value?.name ?? 'Pipeline' })

// #############
// Computed
// #############
/**
 * Tablero con los filtros y la búsqueda aplicados (las etapas siguen todas).
 * Sin filtros es el mismo board: así el drag & drop actualiza los datos en el lugar.
 */
const visibleBoard = computed(() => {
  if (!filtering.value) return board.value
  return board.value.map((stage) => {
    const rows = stage.deals.map((deal) => ({ ...deal, stageName: stage.name, stageOutcome: stage.outcome }))
    const deals = filterRows(rows, activeRules.value, DEAL_FILTER_FIELDS, ctx.value)
      .filter((d) => matchesSearch(search.value, [d.title, d.contact?.name, d.company?.name]))
    return { ...stage, deals }
  })
})

const shownCount = computed(() => visibleBoard.value.reduce((n, s) => n + s.deals.length, 0))
const totalCount = computed(() => board.value.reduce((n, s) => n + s.deals.length, 0))

// El deal abierto vive en la URL (?deal=<id>): el link se puede compartir y "atrás" cierra el panel
const openDealId = computed(() => (typeof route.query.deal === 'string' ? route.query.deal : null))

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

const handleMove = async ({ deal, stageId, position }: { deal: BoardDeal, stageId: string, position: number }) => {
  try {
    await deals.move(deal.id, stageId, position)
    // Con filtros el tablero visible es una copia: se recarga para reflejar el cambio
    if (filtering.value) await refresh()
  } catch {
    // Revierte la actualización optimista recargando el estado real
    toast.error('No se pudo mover la tarjeta; se restauró el tablero.')
    await refresh()
  }
}
</script>

<template>
  <div>
    <header class="board-header">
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
        <DealBoardStats :stages="visibleBoard" />
        <div class="toolbar">
          <span v-if="filtering" class="count">{{ shownCount }} de {{ totalCount }} deals</span>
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
        <DealKanban :stages="visibleBoard" @move="handleMove" @open="openDeal" />
      </template>
      <DealTable v-else :stages="visibleBoard" @open="openDeal" />
    </template>

    <DealDrawer :deal-id="openDealId" :stages="board" @close="closeDeal" @changed="refresh()" />
  </div>
</template>

<style scoped>
.view-name {
  font-weight: 500;
  opacity: 0.55;
}

.board-header {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  margin-bottom: 1.5rem;
  padding: 1rem 1.25rem;
  border-radius: var(--radius-box);
  background:
    radial-gradient(28rem 10rem at 100% 0%, color-mix(in oklab, var(--color-primary) 22%, transparent), transparent 70%),
    var(--color-base-100);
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
