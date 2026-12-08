<script setup lang="ts">
// #############
// Composables
// #############
useHead({ title: 'Nuevo deal' })

const route = useRoute()
const toast = useToast()
const deals = useDeals()

// Desde un contacto llega ?contactId=<id>; desde el tablero, ?pipeline=<id> (y puede llegar ?stageId=<id>)
const contactId = typeof route.query.contactId === 'string' ? route.query.contactId : null
const stageId = typeof route.query.stageId === 'string' ? route.query.stageId : undefined
const pipelineId = typeof route.query.pipeline === 'string' ? route.query.pipeline : undefined
const backTo = contactId ? `/contacts/${contactId}` : pipelineId ? `/deals?pipeline=${pipelineId}` : '/deals'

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
  return [{ label: pipeline?.name ?? 'Deals', to: backTo.startsWith('/deals') ? backTo : '/deals' }, { label: 'Nuevo deal' }]
})

// #############
// Event handlers
// #############
const create = async (value: {
  title: string, value: number, stageId: string, contactMode: 'none' | 'existing' | 'new'
  contactId: string | null, contactName: string, contactEmail: string, company: string
}) => {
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
          :initial="{ contactId, stageId }"
          :pipeline-id="pipelineId"
          allow-new-contact
          submit-label="Crear deal"
          :cancel-to="backTo"
          :saving="saving"
          @submit="create"
        />
      </div>
    </div>
  </div>
</template>
