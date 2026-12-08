<script setup lang="ts">
/**
 * Acciones de la vista cuando los filtros se apartan de ella: "Restablecer",
 * "Actualizar vista" (si es propia) y "Guardar como vista".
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
  /** Pipeline del tablero (Deals): el link al guardar. */
  pipelineId?: string | null
}>()

const emit = defineEmits<{ reset: [] }>()

// #############
// Estado reactivo
// #############
const saving = ref(false)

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
  <div class="view-actions">
    <button type="button" class="btn btn-sm btn-ghost" @click="emit('reset')">Restablecer</button>
    <button v-if="!activeView.builtIn" type="button" class="btn btn-sm btn-ghost" :disabled="saving" @click="handleUpdate">
      Actualizar "{{ activeView.name }}"
    </button>
    <button type="button" class="btn btn-sm btn-outline btn-primary" @click="handleSaveAs">Guardar como vista</button>
  </div>
</template>

<style scoped>
.view-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
}
</style>
