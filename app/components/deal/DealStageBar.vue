<script setup lang="ts">
/**
 * Barra segmentada de etapas del pipeline (ficha del deal y panel del tablero).
 * Ganado en verde y Perdido en rojo; una etapa de cierre nunca cuenta como
 * "pasada". Clic en una etapa emite `select` (el padre mueve el deal).
 */

// #############
// Props & emits
// #############
const props = withDefaults(defineProps<{
  stages: Stage[]
  currentStageId: string
  disabled?: boolean
  /** compact: barra más baja y, en pantallas angostas, solo el nombre de la etapa actual. */
  compact?: boolean
}>(), { disabled: false, compact: false })

const emit = defineEmits<{ select: [stage: Stage] }>()

// #############
// Computed
// #############
const currentIndex = computed(() => props.stages.findIndex((s) => s.id === props.currentStageId))

/** Cada etapa con su color: verde de claro a oscuro, Ganado verde pleno, Perdido rojo. */
const colors = computed(() => stageColors(props.stages))
</script>

<template>
  <ol class="stepper" :class="{ compact }" aria-label="Etapas del pipeline">
    <li
      v-for="(stage, i) in stages"
      :key="stage.id"
      :style="{ '--stage-color': colors[stage.id] }"
      :class="{
        done: i < currentIndex && !stage.outcome,
        current: i === currentIndex,
        won: stage.outcome === 'won',
        lost: stage.outcome === 'lost',
      }"
    >
      <button
        type="button"
        :disabled="disabled"
        :title="stage.name"
        :aria-current="i === currentIndex ? 'step' : undefined"
        @click="stage.id !== currentStageId && emit('select', stage)"
      >
        <span class="bar" />
        <span class="label">{{ stage.name }}</span>
      </button>
    </li>
  </ol>
</template>

<style scoped>
.stepper {
  display: grid;
  grid-auto-columns: minmax(0, 1fr);
  grid-auto-flow: column;
  gap: 0.375rem;
  list-style: none;
}

.stepper button {
  display: flex;
  flex-direction: column;
  gap: 0.625rem;
  width: 100%;
  text-align: left;
  cursor: pointer;
}

.stepper button:disabled {
  cursor: progress;
}

.bar {
  height: 0.3125rem;
  border-radius: 9999px;
  background: var(--color-base-300);
  transition: background 250ms ease, box-shadow 250ms ease;
}

/* Las etapas de cierre se distinguen aunque no estén activas */
.stepper .won .bar,
.stepper .lost .bar {
  background: color-mix(in oklab, var(--stage-color) 22%, var(--color-base-300));
}

.stepper button:hover .bar {
  background: color-mix(in oklab, var(--stage-color) 45%, var(--color-base-300));
}

/* Las pasadas con su color pleno: el degradado muestra el avance */
.stepper .done .bar {
  background: var(--stage-color);
}

.stepper .current .bar {
  background: var(--stage-color);
  box-shadow: 0 0 12px color-mix(in oklab, var(--stage-color) 60%, transparent);
}

.label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.8125rem;
  opacity: 0.6;
}

.stepper .current .label {
  font-weight: 600;
  opacity: 1;
}

.stepper .won.current .label,
.stepper .lost.current .label {
  color: var(--stage-color);
}

/* Compacta (panel del tablero) */
.compact {
  gap: 0.25rem;
}

.compact button {
  gap: 0.375rem;
}

.compact .bar {
  height: 0.25rem;
}

.compact .current .bar {
  box-shadow: 0 0 10px color-mix(in oklab, var(--stage-color) 60%, transparent);
}

.compact .label {
  font-size: 0.6875rem;
}

@media (max-width: 28rem) {
  .compact .label {
    visibility: hidden;
  }

  .compact .current .label {
    visibility: visible;
    overflow: visible;
  }
}
</style>
