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
    <header class="flex flex-wrap items-center justify-between gap-4 mb-6">
      <div class="flex items-center gap-1 min-w-0">
        <h1 class="text-2xl font-bold truncate">
          {{ pipeline?.name ?? 'Pipeline' }}
          <span v-if="activeView.id !== DEFAULT_VIEWS.deals[0]!.id" class="view-name">· {{ activeView.name }}</span>
        </h1>
        <NuxtLink
          v-if="pipeline"
          :to="`/pipelines/${pipeline.id}`"
          class="btn btn-ghost btn-square opacity-60 hover:opacity-100"
          title="Configurar pipeline"
          aria-label="Configurar pipeline"
        >
          <IconSettings class="text-[1.2rem]" />
        </NuxtLink>
      </div>
      <div class="flex gap-2">
        <div class="join">
          <button
            class="btn btn-sm join-item"
            :class="{ 'btn-primary': viewMode === 'kanban' }"
            @click="viewMode = 'kanban'"
          >
            Tablero Kanban
          </button>
          <button
            class="btn btn-sm join-item"
            :class="{ 'btn-primary': viewMode === 'list' }"
            @click="viewMode = 'list'"
          >
            Vista Lista
          </button>
        </div>
        <NuxtLink :to="{ path: '/deals/new', query: { pipeline: pipeline?.id } }" class="btn btn-sm btn-primary" :class="{ 'btn-disabled': !board.length }">
          + Nuevo deal
        </NuxtLink>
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
        <div class="board-toolbar">
          <AppListToolbar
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
          <span v-if="filtering" class="count">{{ shownCount }} de {{ totalCount }} deals</span>
        </div>
        <DealKanban :stages="visibleBoard" @move="handleMove" @open="openDeal" />
      </template>
      <DealTable v-else :stages="visibleBoard" @open="openDeal">
        <template #toolbar>
          <AppListToolbar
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
        </template>
      </DealTable>
    </template>

    <DealDrawer :deal-id="openDealId" :stages="board" @close="closeDeal" @changed="refresh()" />
  </div>
</template>

<style scoped>
.view-name {
  font-weight: 500;
  opacity: 0.55;
}

.board-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.75rem;
}

.count {
  font-size: 0.8125rem;
  opacity: 0.6;
  white-space: nowrap;
}
</style>
