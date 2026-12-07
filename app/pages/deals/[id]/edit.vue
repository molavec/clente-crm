<script setup lang="ts">
const route = useRoute()
const id = String(route.params.id)
const toast = useToast()
const saving = ref(false)

const { data: deal, error } = await useFetch<DealDetail>(`/api/deals/${id}`)
useHead({ title: () => `Editar ${deal.value?.title ?? 'deal'}` })

async function save(value: { title: string, value: number, stageId: string, contactMode: string, contactId: string | null }) {
  saving.value = true
  try {
    await $fetch(`/api/deals/${id}`, {
      method: 'PATCH',
      body: {
        title: value.title,
        value: value.value,
        stageId: value.stageId,
        contactId: value.contactMode === 'existing' ? value.contactId : null,
      },
    })
    toast.success('Deal actualizado')
    await navigateTo(`/deals/${id}`)
  } catch (e) {
    toast.error(getErrorMessage(e, 'No se pudo guardar el deal'))
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div>
    <AppBreadcrumbs
      :items="[
        { label: 'Pipeline principal', to: '/deals' },
        { label: deal?.title ?? '…', to: `/deals/${id}` },
        { label: 'Editar' },
      ]"
    />
    <div v-if="error" class="alert alert-error">
      {{ error.statusCode === 404 ? 'El deal no existe.' : 'No se pudo cargar el deal.' }}
    </div>
    <template v-else-if="deal">
      <h1 class="text-2xl font-bold mb-6">Editar deal</h1>
      <div class="card bg-base-100 shadow-sm">
        <div class="card-body">
          <DealForm
            :initial="{ title: deal.title, value: deal.value, stageId: deal.stageId, contactId: deal.contactId }"
            submit-label="Guardar cambios"
            :cancel-to="`/deals/${id}`"
            :saving="saving"
            @submit="save"
          />
        </div>
      </div>
    </template>
  </div>
</template>
