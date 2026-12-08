<script setup lang="ts">
// #############
// Imports
// #############
import { VueDraggable, type SortableEvent } from 'vue-draggable-plus'

// #############
// Constantes
// #############
const POSITION_GAP = 1000

// #############
// Props & emits
// #############
defineProps<{ stages: BoardStage[] }>()

const emit = defineEmits<{
  move: [payload: { deal: BoardDeal, stageId: string, position: number }]
  open: [dealId: string]
}>()

// #############
// Estado reactivo
// #############
const boardRef = ref<HTMLElement>()

// #############
// Composables
// #############
// Va después del estado porque necesita boardRef.
// Espacio + arrastrar desplaza el tablero; mientras Espacio está presionado se
// desactiva el drag & drop de tarjetas para que el arrastre desplace
const { spaceHeld, panning, overflowing } = useDragScroll(boardRef)

// #############
// Funciones
// #############
const stageTotal = (stage: BoardStage) => stage.deals.reduce((sum, deal) => sum + deal.value, 0)

/** Ganado en verde y Perdido en rojo como acento de la columna; las abiertas usan el borde neutro. */
const stageAccent = (stage: BoardStage) => {
  const tone = stageTone(stage.outcome)
  return tone ? { '--stage-accent': `var(--color-${tone})` } : {}
}

/** Indexación fraccionaria: la posición nueva queda entre las vecinas. */
const positionBetween = (prev?: number, next?: number) => {
  if (prev !== undefined && next !== undefined) return (prev + next) / 2
  if (prev !== undefined) return prev + POSITION_GAP
  if (next !== undefined) return next / 2
  return POSITION_GAP
}

// #############
// Event handlers
// #############
/**
 * Se llama en @add (llega de otra columna) y @update (reordenada en la misma).
 * vue-draggable-plus ya actualizó el v-model antes de este handler,
 * así que stage.deals refleja el orden nuevo.
 */
const handleDrop = (evt: SortableEvent, stage: BoardStage) => {
  const index = evt.newDraggableIndex ?? evt.newIndex
  if (index === undefined) return
  const deal = stage.deals[index]
  if (!deal) return

  const position = positionBetween(stage.deals[index - 1]?.position, stage.deals[index + 1]?.position)

  // Actualización optimista; el padre persiste y revierte si falla
  deal.position = position
  deal.stageId = stage.id
  emit('move', { deal, stageId: stage.id, position })
}
</script>

<template>
  <div
    ref="boardRef"
    class="board"
    :class="{ 'is-pan-ready': spaceHeld, 'is-panning': panning }"
  >
    <div
      v-for="stage in stages"
      :key="stage.id"
      class="column rounded-box bg-base-100 shadow-sm"
      :style="stageAccent(stage)"
    >
      <header class="column-header">
        <h2 class="stage-name" :title="stage.name">{{ stage.name }}</h2>
        <p class="stage-meta">
          {{ formatMoney(stageTotal(stage)) }} · {{ stage.deals.length }} {{ stage.deals.length === 1 ? 'deal' : 'deals' }}
        </p>
      </header>

      <VueDraggable
        v-model="stage.deals"
        group="deals"
        :animation="150"
        :disabled="spaceHeld"
        ghost-class="ghost"
        class="dropzone"
        @add="(evt: SortableEvent) => handleDrop(evt, stage)"
        @update="(evt: SortableEvent) => handleDrop(evt, stage)"
      >
        <DealCard
          v-for="deal in stage.deals"
          :key="deal.id"
          :deal="deal"
          @click="emit('open', deal.id)"
          @keydown.enter="emit('open', deal.id)"
        />
      </VueDraggable>
    </div>
  </div>
  <p v-if="overflowing" class="pan-hint">
    Mantén <kbd class="kbd kbd-xs">Espacio</kbd> y arrastra para desplazarte
  </p>
</template>

<style scoped>
.board {
  display: flex;
  gap: 0.75rem;
  overflow-x: auto;
  padding-bottom: 0.5rem;
}

/* Las columnas se reparten el ancho; recién bajo 11rem aparece scroll */
.column {
  flex: 1 1 0;
  min-width: 11rem;
  max-width: 20rem;
  max-height: 80vh;
  display: flex;
  flex-direction: column;
  padding: 0.625rem;
  border-top: 3px solid var(--stage-accent, var(--color-base-300));
}

.column-header {
  min-width: 0; /* necesario para que el truncado funcione dentro de flex */
  padding: 0 0.25rem;
  margin-bottom: 0.625rem;
}

.stage-name {
  font-weight: 600;
  font-size: 0.875rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.stage-meta {
  font-size: 0.75rem;
  opacity: 0.6;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.dropzone {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  min-height: 7.5rem;
}

/* Modo paneo: cursor de mano en todo el tablero, incluidas las tarjetas */
.is-pan-ready,
.is-pan-ready :deep(*) {
  cursor: grab !important;
}

.is-panning,
.is-panning :deep(*) {
  cursor: grabbing !important;
  user-select: none;
}

.pan-hint {
  margin-top: 0.25rem;
  font-size: 0.75rem;
  opacity: 0.5;
  text-align: right;
}

/* ghost-class se aplica a un elemento de DealCard: :deep para alcanzarlo desde scoped */
.dropzone :deep(.ghost) {
  opacity: 0.4;
}
</style>
