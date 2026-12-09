<script setup lang="ts">
// #############
// Imports
// #############
import type { MockDeal, MockStage } from '~/utils/mock-data'

// #############
// Props & emits
// #############
// max: total de la etapa más grande del tablero, para la barra de participación
const props = defineProps<{ stage: MockStage, deals: MockDeal[], max: number, collapsed?: boolean }>()
const emit = defineEmits<{ drop: [dealId: number], toggle: [] }>()

// #############
// Estado reactivo
// #############
const over = ref(false)

// #############
// Computed
// #############
const total = computed(() => props.deals.reduce((sum, d) => sum + d.value, 0))
const share = computed(() => (props.max ? total.value / props.max : 0))

// #############
// Event handlers
// #############
const handleDragStart = (event: DragEvent, deal: MockDeal) => {
  event.dataTransfer?.setData('text/plain', String(deal.id))
}

const handleDrop = (event: DragEvent) => {
  over.value = false
  const id = Number(event.dataTransfer?.getData('text/plain'))
  if (id) emit('drop', id)
}
</script>

<template>
  <section
    class="lane"
    :class="{ collapsed: props.collapsed, over }"
    :style="{ '--stage': stageColor(props.stage.id) }"
    @dragover.prevent="over = true"
    @dragleave="over = false"
    @drop.prevent="handleDrop"
  >
    <header class="lane-head" @click="emit('toggle')">
      <div class="lane-title">
        <span class="dot" />
        <h4>{{ props.stage.name }}</h4>
        <span class="lane-count">{{ props.deals.length }}</span>
      </div>
      <div v-if="!props.collapsed" class="lane-share">
        <span class="share-bar"><span :style="{ width: `${share * 100}%` }" /></span>
        <span class="lane-total">{{ formatMoney(total) }}</span>
        <span class="lane-probability">{{ props.stage.probability }}%</span>
      </div>
    </header>
    <TransitionGroup v-if="!props.collapsed" name="card" tag="div" class="cards">
      <MockDealCard
        v-for="deal in props.deals"
        :key="deal.id"
        :deal="deal"
        draggable="true"
        @dragstart="handleDragStart($event, deal)"
      />
      <p v-if="!props.deals.length" key="empty" class="empty">Arrastra un deal aquí</p>
    </TransitionGroup>
  </section>
</template>

<style scoped>
.lane {
  display: flex;
  flex: 0 0 15.5rem;
  flex-direction: column;
  border: 1px solid transparent;
  border-radius: var(--crm-radius-box);
  background: color-mix(in oklab, var(--crm-base-300) 45%, transparent);
  transition: border-color 150ms ease, background 150ms ease;
}

.lane.over {
  border-color: var(--crm-primary);
  background: color-mix(in oklab, var(--crm-primary) 10%, var(--crm-base-300));
}

.lane.collapsed {
  flex-basis: 2.75rem;
}

.lane.collapsed .lane-title {
  flex-direction: column;
}

.lane.collapsed h4 {
  flex: none;
  overflow: visible;
  writing-mode: vertical-rl;
}

.lane-head {
  padding: 0.75rem 0.875rem 0.5rem;
  cursor: pointer;
}

.lane.collapsed .lane-head {
  padding-inline: 0.5rem;
}

.lane-title {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.dot {
  width: 0.625rem;
  height: 0.625rem;
  flex-shrink: 0;
  border-radius: 9999px;
  background: var(--stage);
}

h4 {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.875rem;
  font-weight: 650;
}

.lane-count {
  min-width: 1.5rem;
  padding: 0 0.375rem;
  border-radius: 9999px;
  background: var(--crm-base-100);
  font-size: 0.75rem;
  text-align: center;
}

.lane-share {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-top: 0.5rem;
}

.share-bar {
  flex: 1;
  height: 0.25rem;
  overflow: hidden;
  border-radius: 9999px;
  background: var(--crm-base-100);
}

.share-bar span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--stage);
  transition: width 300ms ease;
}

.lane-total {
  font-size: 0.75rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.lane-probability {
  font-size: 0.7rem;
  font-variant-numeric: tabular-nums;
  opacity: 0.6;
}

.cards {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  min-height: 3rem;
  padding: 0.25rem 0.625rem 0.75rem;
}

.empty {
  padding: 1.5rem 0;
  border: 1px dashed var(--crm-base-300);
  border-radius: var(--crm-radius-field);
  font-size: 0.75rem;
  text-align: center;
  opacity: 0.5;
}

.card-move,
.card-enter-active {
  transition: all 300ms ease;
}

.card-enter-from {
  opacity: 0;
  transform: scale(0.95);
}
</style>
