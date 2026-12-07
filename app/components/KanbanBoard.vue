<script setup lang="ts">
import { VueDraggable, type SortableEvent } from 'vue-draggable-plus'

const POSITION_GAP = 1000

defineProps<{ stages: BoardStage[] }>()

const emit = defineEmits<{
  move: [payload: { deal: BoardDeal, stageId: string, position: number }]
  open: [dealId: string]
}>()

/** Indexación fraccionaria: la posición nueva queda entre las vecinas. */
function positionBetween(prev?: number, next?: number) {
  if (prev !== undefined && next !== undefined) return (prev + next) / 2
  if (prev !== undefined) return prev + POSITION_GAP
  if (next !== undefined) return next / 2
  return POSITION_GAP
}

/**
 * Se llama en @add (llega de otra columna) y @update (reordenada en la misma).
 * vue-draggable-plus ya actualizó el v-model antes de este handler,
 * así que stage.deals refleja el orden nuevo.
 */
function onDrop(evt: SortableEvent, stage: BoardStage) {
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
  <div class="board flex gap-4 overflow-x-auto pb-4">
    <div
      v-for="stage in stages"
      :key="stage.id"
      class="column rounded-box bg-base-100 p-3 shadow-sm flex flex-col"
    >
      <div class="flex items-center justify-between mb-3 px-1">
        <span class="font-semibold text-sm">{{ stage.name }}</span>
        <span class="badge badge-sm" :class="stage.color">{{ stage.deals.length }}</span>
      </div>

      <VueDraggable
        v-model="stage.deals"
        group="deals"
        :animation="150"
        ghost-class="ghost"
        class="dropzone flex-1 overflow-y-auto"
        @add="(evt: SortableEvent) => onDrop(evt, stage)"
        @update="(evt: SortableEvent) => onDrop(evt, stage)"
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
</template>

<style scoped>
.column {
  width: 20rem;
  flex-shrink: 0;
  max-height: 80vh;
}

.dropzone {
  display: flex;
  flex-direction: column;
  gap: 0.625rem;
  min-height: 7.5rem;
}

/* ghost-class se aplica a un elemento de DealCard: :deep para alcanzarlo desde scoped */
.dropzone :deep(.ghost) {
  opacity: 0.4;
}
</style>
