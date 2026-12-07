<script setup lang="ts">
const route = useRoute()
const id = String(route.params.id)
const toast = useToast()
const saving = ref(false)

const { data: company, error } = await useFetch<CompanyDetail>(`/api/companies/${id}`)
useHead({ title: () => `Editar ${company.value?.name ?? 'empresa'}` })

async function save(value: { name: string, website: string, industry: string }) {
  saving.value = true
  try {
    await $fetch(`/api/companies/${id}`, { method: 'PATCH', body: value })
    toast.success('Empresa actualizada')
    await navigateTo(`/companies/${id}`)
  } catch (e) {
    toast.error(getErrorMessage(e, 'No se pudo guardar la empresa'))
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div>
    <AppBreadcrumbs
      :items="[
        { label: 'Empresas', to: '/companies' },
        { label: company?.name ?? '…', to: `/companies/${id}` },
        { label: 'Editar' },
      ]"
    />
    <div v-if="error" class="alert alert-error">
      {{ error.statusCode === 404 ? 'La empresa no existe.' : 'No se pudo cargar la empresa.' }}
    </div>
    <template v-else-if="company">
      <h1 class="text-2xl font-bold mb-6">Editar empresa</h1>
      <div class="card bg-base-100 shadow-sm">
        <div class="card-body">
          <CompanyForm
            :initial="{ name: company.name, website: company.website ?? '', industry: company.industry ?? '' }"
            submit-label="Guardar cambios"
            :cancel-to="`/companies/${id}`"
            :saving="saving"
            @submit="save"
          />
        </div>
      </div>
    </template>
  </div>
</template>
