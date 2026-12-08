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

useHead({ title: () => pipeline.value?.name ?? 'Pipeline' })

// #############
// Computed
// #############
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
        <h1 class="text-2xl font-bold truncate">{{ pipeline?.name ?? 'Pipeline' }}</h1>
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
      <DealKanban v-if="viewMode === 'kanban'" :stages="board" @move="handleMove" @open="openDeal" />
      <DealTable v-else :stages="board" @open="openDeal" />
    </template>

    <DealDrawer :deal-id="openDealId" :stages="board" @close="closeDeal" @changed="refresh()" />
  </div>
</template>
