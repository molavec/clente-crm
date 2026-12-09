<script setup lang="ts">
/** Pestañas Actividad / Notas de un deal (ficha y panel lateral del tablero). */

// #############
// Props & emits
// #############
defineProps<{
  deal: Pick<BoardDeal, 'id' | 'updatedAt'>
  /** Menos espacio bajo las pestañas (panel lateral). */
  compact?: boolean
}>()
/** Pestaña abierta; con v-model:tab el padre la conserva aunque el componente se vuelva a montar. */
const tab = defineModel<'activity' | 'notes'>('tab', { default: 'activity' })
</script>

<template>
  <div role="tablist" class="tabs tabs-box tabs-sm self-start">
    <button role="tab" class="tab" :class="{ 'tab-active': tab === 'activity' }" @click="tab = 'activity'">Actividad</button>
    <button role="tab" class="tab" :class="{ 'tab-active': tab === 'notes' }" @click="tab = 'notes'">Notas</button>
  </div>
  <div :class="compact ? 'mt-3' : 'mt-4'">
    <!-- :key fuerza recargar al cambiar de deal o al editarlo (p. ej. cambio de etapa) -->
    <DealActivity v-if="tab === 'activity'" :key="`${deal.id}-${deal.updatedAt}`" :deal-id="deal.id" />
    <NotesPanel v-else :key="deal.id" resource="deals" :id="deal.id" />
  </div>
</template>
