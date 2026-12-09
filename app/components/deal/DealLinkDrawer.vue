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
// Se cargan al abrir: los deals en forma liviana y las etapas de todos los pipelines (para el nuevo)
const { data: dealOptions, pending, execute: loadDeals } = useDealOptions({ immediate: false, server: false })
const { data: stages, execute: loadStages } = useStages(undefined, { immediate: false, server: false })
const { data: pipelines } = usePipelineList()

// #############
// Computed
// #############
const results = computed(() => dealOptions.value.filter((d) => matchesSearch(form.title, [d.title])))

// #############
// Watchers
// #############
watch(() => props.open, async (open) => {
  if (!open) return
  Object.assign(form, { title: '', value: 0, stageId: '' })
  await Promise.all([loadDeals(), loadStages()])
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

const link = async (deal: DealOption) => {
  if (saving.value) return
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
  <AppLinkDrawer
    :open="open"
    title="Vincular deal"
    :eyebrow="contactName"
    :items="results"
    :is-linked="(deal) => isLinked(deal.id)"
    :pending="pending"
    :saving="saving"
    :can-save="!!form.title.trim() && !!form.stageId"
    loading-text="Cargando deals…"
    empty-text="Ningún deal coincide. Guarda el nuevo con el formulario de arriba."
    @close="emit('close')"
    @save="create"
    @pick="link"
  >
    <!-- Nuevo deal: el título también filtra la lista -->
    <template #form>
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
          <DealStageSelect v-model="form.stageId" :stages="stages" :pipelines="pipelines" />
        </label>
      </div>
    </template>

    <template #item="{ item: deal }">
      <p class="font-medium truncate">{{ deal.title }}</p>
      <p class="text-xs opacity-60 truncate">{{ deal.stage.name }} · {{ formatMoney(deal.value) }}</p>
      <p class="text-xs opacity-60 truncate">{{ deal.contact?.name ?? 'Sin contacto' }}</p>
    </template>
  </AppLinkDrawer>
</template>
