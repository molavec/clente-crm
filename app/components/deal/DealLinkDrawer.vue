<script setup lang="ts">
/**
 * Drawer para vincular deals a un contacto: arriba el formulario para crear uno
 * nuevo; abajo todos los deals, filtrados por el título que se va escribiendo.
 * Vincular suma al contacto a los participantes del deal (no reemplaza a nadie).
 */

// #############
// Composables
// #############
const toast = useToast()
const deals = useDeals()

// #############
// Props & emits
// #############
const props = defineProps<{
  open: boolean
  contactId: string
  contactName: string
  /** Deals en los que el contacto ya participa. */
  linkedDealIds: string[]
}>()
const emit = defineEmits<{ close: [], linked: [] }>()

// #############
// Estado reactivo
// #############
const form = reactive({ title: '', value: 0, stageId: '' })
const saving = ref(false)
const titleInput = ref<HTMLInputElement>()

// #############
// Carga de datos
// #############
// El tablero trae todas las etapas con sus deals (y el contacto principal de cada uno)
const { data: board, pending, execute } = useBoard(undefined, { immediate: false, server: false })
const { data: pipelines } = usePipelineList()

// #############
// Computed
// #############
const stages = computed(() => board.value.map(({ id, name, pipelineId }) => ({ id, name, pipelineId })))
const stageGroups = computed(() => groupStagesByPipeline(pipelines.value, stages.value))
const allDeals = computed(() => board.value.flatMap((s) => s.deals.map((d) => ({ ...d, stage: s }))))
const results = computed(() => allDeals.value.filter((d) => matchesSearch(form.title, [d.title])))

// #############
// Watchers
// #############
watch(() => props.open, async (open) => {
  if (!open) return
  Object.assign(form, { title: '', value: 0, stageId: '' })
  await execute()
  form.stageId ||= stages.value[0]?.id ?? ''
  await nextTick()
  titleInput.value?.focus()
})

// #############
// Funciones
// #############
const isLinked = (dealId: string) => props.linkedDealIds.includes(dealId)

// #############
// Event handlers
// #############
const create = async () => {
  if (!form.title.trim() || !form.stageId || saving.value) return
  saving.value = true
  try {
    const deal = await deals.create({ title: form.title, value: form.value || 0, stageId: form.stageId, contactId: props.contactId })
    toast.success(`Deal "${deal.title}" creado`)
    emit('linked')
    emit('close')
  } catch (e) {
    toast.error(getErrorMessage(e, 'No se pudo crear el deal'))
  } finally {
    saving.value = false
  }
}

const link = async (deal: (typeof allDeals.value)[number]) => {
  if (saving.value || isLinked(deal.id)) return
  saving.value = true
  try {
    await deals.addContact(deal.id, props.contactId)
    toast.success(`"${deal.title}" vinculado a ${props.contactName}`)
    emit('linked')
    emit('close')
  } catch (e) {
    toast.error(getErrorMessage(e, 'No se pudo vincular el deal'))
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <AppDrawer :open="open" label="Vincular deal" @close="emit('close')">
    <div class="body">
      <header class="flex items-start justify-between gap-2">
        <div>
          <p class="text-xs uppercase tracking-wider opacity-60">{{ contactName }}</p>
          <h2 class="text-xl font-bold">Vincular deal</h2>
        </div>
        <button class="btn btn-sm btn-ghost btn-square" aria-label="Cerrar" @click="emit('close')">✕</button>
      </header>

      <!-- Nuevo deal: el título también filtra la lista de abajo -->
      <form class="flex flex-col gap-3" @submit.prevent="create">
        <label class="flex flex-col gap-1">
          <span class="text-sm opacity-70">Título *</span>
          <input ref="titleInput" v-model="form.title" class="input w-full" required maxlength="300" placeholder="Título del deal">
        </label>
        <div class="grid grid-cols-2 gap-3">
          <label class="flex flex-col gap-1">
            <span class="text-sm opacity-70">Valor</span>
            <input v-model.number="form.value" type="number" min="0" step="1" class="input w-full">
          </label>
          <label class="flex flex-col gap-1">
            <span class="text-sm opacity-70">Etapa</span>
            <select v-model="form.stageId" class="select w-full" required>
              <template v-if="stageGroups.length > 1">
                <optgroup v-for="group in stageGroups" :key="group.id" :label="group.name">
                  <option v-for="s in group.stages" :key="s.id" :value="s.id">{{ s.name }}</option>
                </optgroup>
              </template>
              <option v-for="s in stages" v-else :key="s.id" :value="s.id">{{ s.name }}</option>
            </select>
          </label>
        </div>
        <button type="submit" class="btn btn-primary self-end" :disabled="saving || !form.title.trim() || !form.stageId">
          <span v-if="saving" class="loading loading-spinner loading-sm" />
          Guardar nuevo
        </button>
      </form>

      <div class="divider my-0 text-xs opacity-60">o elige uno existente</div>

      <p v-if="pending" class="text-sm opacity-60">Cargando deals…</p>
      <p v-else-if="results.length === 0" class="text-sm opacity-60">
        Ningún deal coincide. Guarda el nuevo con el formulario de arriba.
      </p>
      <ul v-else class="list bg-base-200 rounded-box">
        <li v-for="deal in results" :key="deal.id" class="list-row items-center">
          <div class="min-w-0">
            <p class="font-medium truncate">{{ deal.title }}</p>
            <p class="text-xs opacity-60 truncate">
              {{ deal.stage.name }} · {{ formatMoney(deal.value) }}
            </p>
            <p class="text-xs opacity-60 truncate">{{ deal.contact?.name ?? 'Sin contacto' }}</p>
          </div>
          <span v-if="isLinked(deal.id)" class="badge badge-sm badge-ghost">Ya vinculado</span>
          <button v-else class="btn btn-xs" :disabled="saving" @click="link(deal)">Vincular</button>
        </li>
      </ul>
    </div>
  </AppDrawer>
</template>

<style scoped>
.body {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  padding: 1.5rem;
}

.list-row {
  grid-template-columns: minmax(0, 1fr) auto;
}
</style>
