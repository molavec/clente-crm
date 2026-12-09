<script setup lang="ts">
/** Select de etapa; con varios pipelines, las etapas van agrupadas por pipeline. */

// #############
// Props & emits
// #############
const props = defineProps<{
  stages: Pick<Stage, 'id' | 'name' | 'pipelineId'>[]
  pipelines: EntityRef[]
}>()
const stageId = defineModel<string>({ required: true })

// #############
// Computed
// #############
// Con un solo pipeline no hace falta agrupar
const groups = computed(() => groupStagesByPipeline(props.pipelines, props.stages))
</script>

<template>
  <select v-model="stageId" class="select w-full" required>
    <template v-if="groups.length > 1">
      <optgroup v-for="group in groups" :key="group.id" :label="group.name">
        <option v-for="stage in group.stages" :key="stage.id" :value="stage.id">{{ stage.name }}</option>
      </optgroup>
    </template>
    <option v-for="stage in stages" v-else :key="stage.id" :value="stage.id">{{ stage.name }}</option>
  </select>
</template>
