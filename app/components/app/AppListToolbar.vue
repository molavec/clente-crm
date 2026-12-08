<script setup lang="ts">
/**
 * Barra de un listado: búsqueda, filtros y, si los filtros se apartan de la vista
 * activa, sus acciones (AppViewActions).
 */

// #############
// Props & emits
// #############
const props = defineProps<{
  resource: ViewResource
  activeView: ListView
  /** Reglas aplicables (sin las incompletas), para guardar. */
  activeRules: FilterRule[]
  dirty: boolean
  placeholder: string
  /** Pipeline del tablero (Deals): sus etapas y el link al guardar. */
  pipelineId?: string | null
  /** Oculta los filtros y las acciones de la vista: el listado los muestra en otro lugar (p. ej. el header del tablero). */
  hideFilters?: boolean
}>()

const emit = defineEmits<{ reset: [] }>()

const search = defineModel<string>('search', { required: true })
const rules = defineModel<FilterRule[]>('rules', { required: true })

// #############
// Carga de datos
// #############
const options = useFilterOptions(() => props.pipelineId)
</script>

<template>
  <div class="list-toolbar">
    <label class="input input-sm search">
      <IconSearch class="search-icon" />
      <input v-model="search" type="search" :placeholder="placeholder">
    </label>

    <template v-if="!hideFilters">
      <AppFilterBar v-model="rules" :fields="FILTER_FIELDS[resource]" :options="options" />
      <AppViewActions
        v-if="dirty"
        class="view-actions"
        :resource="resource"
        :active-view="activeView"
        :active-rules="activeRules"
        :pipeline-id="pipelineId"
        @reset="emit('reset')"
      />
    </template>
  </div>
</template>
<style scoped>
.list-toolbar {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  min-width: 0;
}

.search {
  width: 100%;
  max-width: 18rem;
}

.search-icon {
  font-size: 0.875rem;
  opacity: 0.5;
}

.view-actions {
  margin-left: auto;
}
</style>
