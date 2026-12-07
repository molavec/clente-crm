<script setup lang="ts">
useHead({ title: 'Pipeline' })

const route = useRoute()
const router = useRouter()

// El deal abierto vive en la URL (?deal=<id>): el link se puede compartir y "atrás" cierra el panel
const openDealId = computed(() => (typeof route.query.deal === 'string' ? route.query.deal : null))

function openDeal(id: string) {
  router.push({ query: { ...route.query, deal: id } })
}

function closeDeal() {
  const { deal: _deal, ...rest } = route.query
  router.push({ query: rest })
}

const viewMode = ref<'kanban' | 'list'>('kanban')
const toast = ref('')
const newDealModal = ref<{ open: () => void }>()

// deep: true es obligatorio: Nuxt 4 usa shallowRef por defecto, y el drag & drop
// muta stage.deals por dentro. Sin reactividad profunda Vue no re-renderiza y
// la tarjeta vuelve visualmente a su lugar aunque el PATCH sí se guarde.
const { data: board, refresh, error } = await useFetch<BoardStage[]>('/api/board', {
  default: () => [],
  deep: true,
})

function showToast(message: string) {
  toast.value = message
  setTimeout(() => (toast.value = ''), 4000)
}

async function onMove({ deal, stageId, position }: { deal: BoardDeal, stageId: string, position: number }) {
  try {
    await $fetch('/api/deals/move', {
      method: 'PATCH',
      body: { dealId: deal.id, stageId, position },
    })
  } catch {
    // Revierte la actualización optimista recargando el estado real
    showToast('No se pudo mover la tarjeta; se restauró el tablero.')
    await refresh()
  }
}
</script>

<template>
  <div>
    <header class="flex flex-wrap items-center justify-between gap-4 mb-6">
      <h1 class="text-2xl font-bold">Pipeline principal</h1>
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
        <button class="btn btn-sm btn-primary" :disabled="!board.length" @click="newDealModal?.open()">
          + Oportunidad
        </button>
      </div>
    </header>

    <div v-if="error" class="alert alert-error">
      No se pudo cargar el tablero. ¿Está la base de datos levantada (<code>pnpm db:up</code>)?
    </div>
    <div v-else-if="!board.length" class="alert">
      No hay etapas. Ejecuta <code>pnpm db:seed</code> para crear las etapas por defecto.
    </div>
    <template v-else>
      <KanbanBoard v-if="viewMode === 'kanban'" :stages="board" @move="onMove" @open="openDeal" />
      <DealsTable v-else :stages="board" @open="openDeal" />
    </template>

    <NewDealModal ref="newDealModal" :stages="board" @created="refresh()" />

    <DealDrawer :deal-id="openDealId" @close="closeDeal" />

    <div v-if="toast" class="toast toast-end">
      <div class="alert alert-warning">{{ toast }}</div>
    </div>
  </div>
</template>
