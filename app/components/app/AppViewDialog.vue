<script setup lang="ts">
/**
 * Crear o editar una vista: nombre + filtros. Al guardar abre el listado con la
 * vista aplicada. Lo abre useViewDialog() (panel lateral y "Guardar como vista").
 */

// #############
// Composables
// #############
const { state, closeViewDialog } = useViewDialog()
const viewsApi = useViews()
const toast = useToast()

// #############
// Estado reactivo
// #############
const dialog = ref<HTMLDialogElement>()
const name = ref('')
const rules = ref<FilterRule[]>([])
const saving = ref(false)

// #############
// Carga de datos
// #############
const options = useFilterOptions(() => state.value?.pipelineId)

// #############
// Computed
// #############
const fields = computed(() => (state.value ? FILTER_FIELDS[state.value.resource] : {}))
const title = computed(() => (state.value?.view ? 'Editar vista' : 'Nueva vista'))
const canSave = computed(() => name.value.trim() !== '' && !saving.value)

// #############
// Watchers
// #############
watch(state, (value) => {
  if (value) {
    name.value = value.view?.name ?? ''
    rules.value = value.rules.map((r) => ({ ...r }))
    dialog.value?.showModal()
  } else {
    dialog.value?.close()
  }
})

// #############
// Event handlers
// #############
const handleSave = async () => {
  const current = state.value
  if (!current || !canSave.value) return
  saving.value = true
  // Las reglas incompletas no se guardan
  const filters = rules.value.filter((r) => fields.value[r.field] && isRuleComplete(r, fields.value[r.field]!.type))
  try {
    const view = current.view
      ? await viewsApi.update(current.view.id, { name: name.value.trim(), filters })
      : await viewsApi.create({ resource: current.resource, name: name.value.trim(), filters })
    toast.success(current.view ? `Vista "${view.name}" actualizada` : `Vista "${view.name}" creada`)
    closeViewDialog()
    await navigateTo(viewLink(current.resource, view.id, current.pipelineId))
  } catch (e) {
    toast.error(getErrorMessage(e, 'No se pudo guardar la vista'))
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <!-- @close cubre Esc y el clic fuera -->
  <dialog ref="dialog" class="modal" @close="state && closeViewDialog()">
    <form v-if="state" class="modal-box view-box" @submit.prevent="handleSave">
      <h3 class="text-lg font-bold">{{ title }}</h3>

      <label class="field">
        <span class="field-label">Nombre</span>
        <input v-model="name" class="input w-full" maxlength="60" placeholder="Ej.: Grandes en negociación" required>
      </label>

      <div class="field">
        <span class="field-label">Filtros</span>
        <AppFilterBar v-model="rules" :fields="fields" :options="options" />
        <p v-if="!rules.length" class="hint">Sin filtros la vista muestra todo.</p>
      </div>

      <div class="modal-action">
        <button type="button" class="btn btn-ghost" @click="closeViewDialog">Cancelar</button>
        <button type="submit" class="btn btn-primary" :disabled="!canSave">{{ state.view ? 'Guardar' : 'Crear vista' }}</button>
      </div>
    </form>
    <form method="dialog" class="modal-backdrop"><button>cerrar</button></form>
  </dialog>
</template>

<style scoped>
/* visible: el editor de filtros se despliega fuera de la caja */
.view-box {
  overflow: visible;
  max-width: 36rem;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  margin-top: 1rem;
}

.field-label {
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: color-mix(in oklab, var(--color-base-content) 55%, transparent);
}

.hint {
  font-size: 0.8125rem;
  opacity: 0.6;
}
</style>
