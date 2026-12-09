<script setup lang="ts">
/** Badge de la etapa de un deal, con el color que le toca en su pipeline (ver withStageColors). */

// #############
// Props & emits
// #############
const props = defineProps<{
  stage: StageRef
  /** Etapas del pipeline del deal, con su color (depende de la posición de la etapa entre ellas). */
  stages: ColoredStage[]
}>()

// #############
// Computed
// #############
const style = computed(() => stageBadgeStyle(props.stages.find((s) => s.id === props.stage.id)?.color, props.stage.outcome))
</script>

<template>
  <span class="badge badge-sm font-semibold" :style="style">{{ stage.name }}</span>
</template>
