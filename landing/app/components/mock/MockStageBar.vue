<script setup lang="ts">
// #############
// Imports
// #############
import { MOCK_STAGES } from '~/utils/mock-data'

// #############
// Props & emits
// #############
const stageId = defineModel<string>({ required: true })

// #############
// Computed
// #############
const currentIndex = computed(() => MOCK_STAGES.findIndex((s) => s.id === stageId.value))
</script>

<template>
  <ol class="stage-bar">
    <li
      v-for="(stage, i) in MOCK_STAGES"
      :key="stage.id"
      class="step"
      :class="{ done: i <= currentIndex && !(stageId === 'lost' && stage.id === 'won'), current: stage.id === stageId }"
      :style="{ '--stage': stageColor(stage.id) }"
      :title="stage.name"
      @click="stageId = stage.id"
    >
      {{ stage.name }}
    </li>
  </ol>
</template>

<style scoped>
.stage-bar {
  display: flex;
  gap: 0.2rem;
}

.step {
  flex: 1;
  overflow: hidden;
  padding: 0.3rem 0.4rem;
  border-radius: 0.3rem;
  background: var(--crm-base-300);
  font-size: 0.68rem;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
  cursor: pointer;
  opacity: 0.7;
  transition: background 200ms ease, color 200ms ease;
}

.step:hover {
  opacity: 1;
}

.step.done {
  background: var(--stage);
  color: var(--crm-base-200);
  font-weight: 600;
  opacity: 1;
}

.step.current {
  box-shadow: 0 0 0 2px var(--crm-base-100), 0 0 0 3px var(--stage);
}
</style>
