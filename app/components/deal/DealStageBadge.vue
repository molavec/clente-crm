<script setup lang="ts">
/** Badge de la etapa de un deal, con el color que le toca en su pipeline (ver stageColors). */

// #############
// Props & emits
// #############
const props = defineProps<{
  stage: StageRef
  /** Etapas del pipeline del deal: el color depende de la posición de la etapa entre ellas. */
  stages: Stage[]
}>()

// #############
// Computed
// #############
const style = computed(() => stageBadgeStyle(stageColors(props.stages)[props.stage.id], props.stage.outcome))
</script>

<template>
  <span class="badge badge-sm font-semibold" :style="style">{{ stage.name }}</span>
</template>
