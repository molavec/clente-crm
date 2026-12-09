<script setup lang="ts">
// #############
// Imports
// #############
import { MOCK_DEALS, MOCK_STAGES } from '~/utils/mock-data'

// #############
// Constantes
// #############
const TABS = [
  { label: 'Tablero', icon: 'i-lucide-kanban', slot: 'board' as const },
  { label: 'Panel lateral', icon: 'i-lucide-panel-right', slot: 'drawer' as const },
  { label: 'Lista', icon: 'i-lucide-list', slot: 'list' as const },
]
const POINTS = [
  { icon: 'i-lucide-percent', title: 'Probabilidad por etapa', text: 'Cada etapa define la suya; ajústala a mano cuando lo necesites.' },
  { icon: 'i-lucide-list-filter', title: 'Filtros y vistas', text: 'Filtra en línea y guarda tus combinaciones favoritas.' },
  { icon: 'i-lucide-chart-no-axes-column', title: 'KPIs al instante', text: 'Abiertos, ganados y perdidos, siempre en el encabezado.' },
]
const LANE_STAGES = MOCK_STAGES.filter((s) => s.id !== 'new')

// #############
// Estado reactivo
// #############
const collapsed = ref<string[]>(['lost'])
const deals = ref(MOCK_DEALS.map((d) => ({ ...d })))

// #############
// Computed
// #############
const maxTotal = computed(() => Math.max(1, ...LANE_STAGES.map((s) =>
  deals.value.filter((d) => d.stageId === s.id).reduce((n, d) => n + d.value, 0))))

// #############
// Funciones
// #############
const toggle = (id: string) => {
  collapsed.value = collapsed.value.includes(id) ? collapsed.value.filter((c) => c !== id) : [...collapsed.value, id]
}

// #############
// Event handlers
// #############
const handleDrop = (stageId: string, dealId: number) => {
  const deal = deals.value.find((d) => d.id === dealId)
  const stage = MOCK_STAGES.find((s) => s.id === stageId)
  if (!deal || !stage) return
  deal.stageId = stageId
  deal.probability = stage.probability
}
</script>

<template>
  <LandingSection
    id="deals"
    headline="Deals"
    title="Tus deals, siempre a la vista."
    description="Del primer contacto al cierre, cada oportunidad tiene su lugar. Tablero, panel lateral o lista: tú eliges cómo trabajar."
  >
    <LandingReveal>
      <UTabs :items="TABS" class="w-full" :ui="{ list: 'max-w-md mx-auto mb-8' }">
        <template #board>
          <MockFrame url="clente-crm.local/deals">
            <div class="lanes">
              <MockKanbanLane
                v-for="stage in LANE_STAGES"
                :key="stage.id"
                :stage="stage"
                :deals="deals.filter((d) => d.stageId === stage.id)"
                :max="maxTotal"
                :collapsed="collapsed.includes(stage.id)"
                @toggle="toggle(stage.id)"
                @drop="handleDrop(stage.id, $event)"
              />
            </div>
          </MockFrame>
          <p class="mt-4 text-center text-sm text-dimmed">Haz clic en el nombre de una etapa para contraerla.</p>
        </template>
        <template #drawer>
          <MockDealDrawer />
          <p class="mt-4 text-center text-sm text-dimmed">Haz clic en la barra de etapas: la probabilidad se actualiza sola.</p>
        </template>
        <template #list>
          <MockDealTable />
          <p class="mt-4 text-center text-sm text-dimmed">Activa y desactiva el filtro de etapa.</p>
        </template>
      </UTabs>
    </LandingReveal>
    <div class="mt-14 grid gap-6 md:grid-cols-3">
      <LandingReveal v-for="p in POINTS" :key="p.title">
        <UPageFeature :icon="p.icon" :title="p.title" :description="p.text" />
      </LandingReveal>
    </div>
  </LandingSection>
</template>

<style scoped>
.lanes {
  display: flex;
  gap: 0.5rem;
  align-items: flex-start;
  min-width: 56rem;
  min-height: 24rem;
  padding: 1rem;
}
</style>
