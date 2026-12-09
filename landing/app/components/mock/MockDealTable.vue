<script setup lang="ts">
// #############
// Imports
// #############
import { MOCK_DEALS, MOCK_STAGES } from '~/utils/mock-data'

// #############
// Estado reactivo
// #############
const onlyProposal = ref(true)

// #############
// Computed
// #############
const rows = computed(() => onlyProposal.value
  ? MOCK_DEALS.filter((d) => d.stageId === 'proposal' || d.stageId === 'contacted')
  : MOCK_DEALS)

// #############
// Funciones
// #############
const stageName = (id: string) => MOCK_STAGES.find((s) => s.id === id)?.name ?? ''
</script>

<template>
  <MockFrame url="clente-crm.local/deals?vista=lista">
    <div class="list">
      <div class="toolbar">
        <span class="view"><UIcon name="i-lucide-star" /> Mis oportunidades calientes</span>
        <span class="search"><UIcon name="i-lucide-search" /> Buscar…</span>
      </div>
      <div class="filters">
        <button type="button" class="filter" :class="{ off: !onlyProposal }" @click="onlyProposal = !onlyProposal">
          Etapa: Contactado, Propuesta
          <UIcon :name="onlyProposal ? 'i-lucide-x' : 'i-lucide-plus'" />
        </button>
        <span class="filter">Monto &gt; $5.000</span>
        <span class="add">+ Filtro</span>
        <span class="count">{{ rows.length }} de {{ MOCK_DEALS.length }} deals</span>
      </div>
      <table>
        <thead>
          <tr><th>Deal</th><th>Empresa</th><th>Etapa</th><th class="num">Monto</th><th class="num">Prob.</th><th>Cierre</th></tr>
        </thead>
        <TransitionGroup name="row" tag="tbody">
          <tr v-for="deal in rows" :key="deal.id">
            <td class="strong">{{ deal.title }}</td>
            <td>{{ deal.company }}</td>
            <td>
              <span class="badge" :style="{ background: stageColor(deal.stageId) }">{{ stageName(deal.stageId) }}</span>
            </td>
            <td class="num strong">{{ formatMoney(deal.value) }}</td>
            <td class="num">{{ deal.probability }}%</td>
            <td class="muted">{{ deal.close }}</td>
          </tr>
        </TransitionGroup>
      </table>
    </div>
  </MockFrame>
</template>

<style scoped>
.list {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  min-width: 44rem;
  min-height: 26rem;
  padding: 1rem;
}

.toolbar,
.filters {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.view {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-weight: 600;
}

.view :deep(svg),
.view .iconify {
  color: var(--crm-primary);
}

.search {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  width: 14rem;
  margin-left: auto;
  padding: 0.3rem 0.65rem;
  border: 1px solid var(--crm-base-300);
  border-radius: var(--crm-radius-field);
  font-size: 0.75rem;
  opacity: 0.55;
}

.filter {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.2rem 0.6rem;
  border: 1px solid color-mix(in oklab, var(--crm-primary) 50%, transparent);
  border-radius: 9999px;
  background: color-mix(in oklab, var(--crm-primary) 12%, transparent);
  font-size: 0.72rem;
  cursor: pointer;
}

.filter.off {
  border-color: var(--crm-base-300);
  background: transparent;
  opacity: 0.6;
}

.add {
  font-size: 0.72rem;
  color: var(--crm-primary);
}

.count {
  margin-left: auto;
  font-size: 0.72rem;
  opacity: 0.6;
}

table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.8rem;
}

th {
  padding: 0.5rem;
  border-bottom: 1px solid var(--crm-base-300);
  font-size: 0.7rem;
  font-weight: 500;
  text-align: left;
  opacity: 0.6;
}

td {
  padding: 0.55rem 0.5rem;
  border-bottom: 1px solid color-mix(in oklab, var(--crm-base-300) 60%, transparent);
}

.num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.strong {
  font-weight: 600;
}

.muted {
  opacity: 0.6;
}

.badge {
  padding: 0.1rem 0.5rem;
  border-radius: 9999px;
  color: var(--crm-base-200);
  font-size: 0.68rem;
  font-weight: 600;
  white-space: nowrap;
}

.row-enter-active,
.row-leave-active {
  transition: opacity 250ms ease;
}

.row-enter-from,
.row-leave-to {
  opacity: 0;
}
</style>
