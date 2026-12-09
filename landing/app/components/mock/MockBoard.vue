<script setup lang="ts">
// #############
// Imports
// #############
import { MOCK_DEALS, MOCK_STAGES } from '~/utils/mock-data'

// #############
// Constantes
// #############
const RAIL = ['i-lucide-kanban', 'i-lucide-users', 'i-lucide-building-2', 'i-lucide-settings']
const BOARD_STAGES = MOCK_STAGES.filter((s) => s.id !== 'lost')

// #############
// Estado reactivo
// #############
const deals = ref(MOCK_DEALS.map((d) => ({ ...d })))

// #############
// Computed
// #############
const kpis = computed(() => {
  const sum = (ids: string[]) => deals.value.filter((d) => ids.includes(d.stageId)).reduce((s, d) => s + d.value, 0)
  const open = deals.value.filter((d) => !MOCK_STAGES.find((s) => s.id === d.stageId)?.outcome)
  return [
    { label: 'Abiertos', value: formatMoney(sum(['new', 'contacted', 'proposal'])), sub: `${open.length} deals` },
    { label: 'Ponderado', value: formatMoney(open.reduce((s, d) => s + (d.value * d.probability) / 100, 0)), sub: 'por probabilidad' },
    { label: 'Ganados', value: formatMoney(sum(['won'])), sub: 'este mes' },
  ]
})

const maxTotal = computed(() => Math.max(1, ...BOARD_STAGES.map((s) => dealsOf(s.id).reduce((n, d) => n + d.value, 0))))

// #############
// Funciones
// #############
const dealsOf = (stageId: string) => deals.value.filter((d) => d.stageId === stageId)

// #############
// Event handlers
// #############
const handleDrop = (stageId: string, dealId: number) => {
  const deal = deals.value.find((d) => d.id === dealId)
  const stage = MOCK_STAGES.find((s) => s.id === stageId)
  if (!deal || !stage || deal.stageId === stageId) return
  // Igual que en la app: al cambiar de etapa toma su probabilidad
  deal.stageId = stageId
  deal.probability = stage.probability
}
</script>

<template>
  <MockFrame url="clente-crm.local/deals">
    <div class="board">
      <nav class="rail">
        <span class="logo">N</span>
        <UIcon
          v-for="(icon, i) in RAIL"
          :key="icon"
          :name="icon"
          class="rail-item"
          :class="{ active: i === 0 }"
        />
      </nav>
      <div class="main">
        <header class="board-header">
          <div class="row">
            <h3>Pipeline de ventas</h3>
            <span class="chip"><UIcon name="i-lucide-kanban" /> Tablero</span>
            <span class="btn-primary"><UIcon name="i-lucide-plus" /> Nuevo deal</span>
          </div>
          <div class="row">
            <ul class="kpis">
              <li v-for="kpi in kpis" :key="kpi.label" class="kpi">
                <span class="kpi-label">{{ kpi.label }}</span>
                <span class="kpi-value">{{ kpi.value }}</span>
              </li>
            </ul>
            <span class="search"><UIcon name="i-lucide-search" /> Buscar deals…</span>
          </div>
        </header>
        <div class="lanes">
          <MockKanbanLane
            v-for="stage in BOARD_STAGES"
            :key="stage.id"
            :stage="stage"
            :deals="dealsOf(stage.id)"
            :max="maxTotal"
            @drop="handleDrop(stage.id, $event)"
          />
        </div>
      </div>
    </div>
  </MockFrame>
</template>

<style scoped>
.board {
  display: flex;
  min-width: 60rem;
  min-height: 30rem;
}

.rail {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  padding: 0.9rem 0.6rem;
  border-right: 1px solid var(--crm-base-300);
  background: var(--crm-base-100);
}

.logo {
  display: grid;
  place-items: center;
  width: 2rem;
  height: 2rem;
  border-radius: 0.6rem;
  background: var(--crm-primary);
  color: var(--crm-base-200);
  font-weight: 800;
}

.rail-item {
  width: 1.15rem;
  height: 1.15rem;
  opacity: 0.5;
}

.rail-item.active {
  color: var(--crm-primary);
  opacity: 1;
}

.main {
  flex: 1;
  min-width: 0;
  padding: 0.9rem;
}

.board-header {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  margin-bottom: 0.9rem;
  padding: 0.9rem 1rem;
  border: 1px solid var(--crm-base-300);
  border-radius: var(--crm-radius-box);
  background: var(--crm-glow);
}

.row {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

h3 {
  flex: 1;
  font-size: 1.05rem;
  font-weight: 700;
}

.chip,
.search {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.3rem 0.65rem;
  border: 1px solid var(--crm-base-300);
  border-radius: var(--crm-radius-field);
  font-size: 0.75rem;
  opacity: 0.85;
}

.search {
  width: 14rem;
  margin-left: auto;
  opacity: 0.55;
}

.btn-primary {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.3rem 0.75rem;
  border-radius: var(--crm-radius-field);
  background: var(--crm-primary);
  color: var(--crm-base-200);
  font-size: 0.75rem;
  font-weight: 600;
}

.kpis {
  display: flex;
  gap: 1.75rem;
}

.kpi {
  display: flex;
  flex-direction: column;
}

.kpi-label {
  font-size: 0.7rem;
  opacity: 0.6;
}

.kpi-value {
  font-size: 1.05rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.lanes {
  display: flex;
  gap: 0.5rem;
  align-items: flex-start;
}
</style>
