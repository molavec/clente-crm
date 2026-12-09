<script setup lang="ts">
// #############
// Constantes
// #############
const KINDS = [
  { id: 'open', label: 'Abiertos', one: 'deal abierto', many: 'deals abiertos', color: 'var(--color-primary)' },
  { id: 'won', label: 'Ganados', one: 'deal ganado', many: 'deals ganados', color: 'var(--color-success)' },
  { id: 'lost', label: 'Perdidos', one: 'deal perdido', many: 'deals perdidos', color: 'var(--color-error)' },
] as const

// #############
// Props & emits
// #############
const props = defineProps<{
  stages: BoardStage[]
  /** Filtro del tablero: solo cuentan los deals que lo cumplen (sin él, todos). */
  matches?: (deal: BoardDeal) => boolean
}>()

// #############
// Computed
// #############
/** Monto y cantidad de deals por resultado de la etapa (abierta, ganada o perdida). */
const stats = computed(() => {
  const acc = { open: { value: 0, count: 0 }, won: { value: 0, count: 0 }, lost: { value: 0, count: 0 } }
  for (const stage of props.stages) {
    const bucket = acc[stage.outcome ?? 'open']
    const deals = props.matches ? stage.deals.filter(props.matches) : stage.deals
    bucket.count += deals.length
    bucket.value += sumValues(deals)
  }
  return KINDS.map((kind) => ({ ...kind, ...acc[kind.id] }))
})
</script>

<template>
  <ul class="kpis">
    <li
      v-for="stat in stats"
      :key="stat.id"
      class="kpi"
      :style="{ '--tint': stat.color }"
      :title="`${formatMoney(stat.value)} · ${stat.count} ${stat.count === 1 ? stat.one : stat.many}`"
    >
      <p class="kpi-label"><span class="dot" />{{ stat.label }} <span class="kpi-count">{{ stat.count }}</span></p>
      <p class="kpi-value">{{ formatCompactMoney(stat.value) }}</p>
    </li>
  </ul>
</template>

<style scoped>
.kpis {
  /* Sin encogerse: si no caben junto al título, baja la lista completa (la fila del header envuelve) */
  display: flex;
  flex: none;
  gap: 1.5rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.kpi {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.kpi-label {
  display: flex;
  align-items: center;
  gap: 0.375rem;
  white-space: nowrap;
  font-size: 0.75rem;
  color: color-mix(in oklab, var(--color-base-content) 60%, transparent);
}

.dot {
  width: 0.4375rem;
  height: 0.4375rem;
  border-radius: 999px;
  background: var(--tint);
}

.kpi-count {
  font-variant-numeric: tabular-nums;
  opacity: 0.8;
}

.kpi-value {
  font-size: 1.125rem;
  font-weight: 700;
  line-height: 1.3;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
}
</style>
