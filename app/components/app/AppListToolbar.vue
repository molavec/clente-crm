<script setup lang="ts">
/**
 * Barra de un listado: búsqueda, filtros y, si los filtros se apartan de la vista
 * activa, "Restablecer" y "Guardar como vista" (o "Actualizar vista" si es propia).
 */

// #############
// Composables
// #############
const { openViewDialog } = useViewDialog()
const viewsApi = useViews()
const toast = useToast()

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
}>()

const emit = defineEmits<{ reset: [] }>()

const search = defineModel<string>('search', { required: true })
const rules = defineModel<FilterRule[]>('rules', { required: true })

// #############
// Estado reactivo
// #############
const saving = ref(false)

// #############
// Carga de datos
// #############
const options = useFilterOptions(() => props.pipelineId)

// #############
// Event handlers
// #############
const handleSaveAs = () => {
  openViewDialog({ resource: props.resource, rules: props.activeRules, pipelineId: props.pipelineId ?? null })
}

const handleUpdate = async () => {
  saving.value = true
  try {
    await viewsApi.update(props.activeView.id, { filters: props.activeRules })
    toast.success(`Vista "${props.activeView.name}" actualizada`)
  } catch (e) {
    toast.error(getErrorMessage(e, 'No se pudo actualizar la vista'))
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="list-toolbar">
    <label class="input input-sm search">
      <IconSearch class="search-icon" />
      <input v-model="search" type="search" :placeholder="placeholder">
    </label>

    <AppFilterBar v-model="rules" :fields="FILTER_FIELDS[resource]" :options="options" />

    <div v-if="dirty" class="view-actions">
      <button type="button" class="btn btn-sm btn-ghost" @click="emit('reset')">Restablecer</button>
      <button v-if="!activeView.builtIn" type="button" class="btn btn-sm btn-ghost" :disabled="saving" @click="handleUpdate">
        Actualizar "{{ activeView.name }}"
      </button>
      <button type="button" class="btn btn-sm btn-outline btn-primary" @click="handleSaveAs">Guardar como vista</button>
    </div>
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
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
  margin-left: auto;
}
</style>
