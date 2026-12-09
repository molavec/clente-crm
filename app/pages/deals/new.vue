<script setup lang="ts">
// #############
// Imports
// #############
import type { DealFormValue } from '~/components/deal/DealForm.vue'

// #############
// Composables
// #############
useHead({ title: 'Nuevo deal' })

const route = useRoute()
const toast = useToast()
const deals = useDeals()

// Desde el tablero llega ?pipeline=<id>: su primera etapa es la inicial
const pipelineId = queryString(route.query.pipeline) ?? undefined
const backTo = pipelineId ? boardPath(pipelineId) : '/deals'

// #############
// Estado reactivo
// #############
const saving = ref(false)

// #############
// Carga de datos
// #############
const { data: pipelines } = await usePipelineList()

// #############
// Computed
// #############
const crumbs = computed(() => {
  const pipeline = pipelines.value.find((p) => p.id === pipelineId)
  return [{ label: pipeline?.name ?? 'Deals', to: backTo }, { label: 'Nuevo deal' }]
})

// #############
// Event handlers
// #############
const create = async (value: DealFormValue) => {
  saving.value = true
  try {
    const deal = await deals.create({
      title: value.title,
      value: value.value,
      stageId: value.stageId,
      contactId: value.contactMode === 'existing' ? value.contactId ?? undefined : undefined,
      // Los opcionales vacíos se omiten para pasar la validación
      ...(value.contactMode === 'new' && {
        contactName: value.contactName,
        contactEmail: value.contactEmail || undefined,
        company: value.company || undefined,
      }),
    })
    toast.success(`Deal "${deal.title}" creado`)
    await navigateTo(`/deals/${deal.id}`)
  } catch (e) {
    toast.error(getErrorMessage(e, 'No se pudo crear el deal'))
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div>
    <AppBreadcrumbs :items="crumbs" />
    <h1 class="text-2xl font-bold mb-6">Nuevo deal</h1>
    <div class="card bg-base-100 shadow-sm">
      <div class="card-body">
        <DealForm
          :pipeline-id="pipelineId"
          submit-label="Crear deal"
          :cancel-to="backTo"
          :saving="saving"
          @submit="create"
        />
      </div>
    </div>
  </div>
</template>
