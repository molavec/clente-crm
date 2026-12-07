<script setup lang="ts">
useHead({ title: 'Nueva empresa' })

const toast = useToast()
const saving = ref(false)

async function create(value: { name: string, website: string, industry: string }) {
  saving.value = true
  try {
    const company = await $fetch<Company>('/api/companies', { method: 'POST', body: value })
    toast.success(`Empresa "${company.name}" creada`)
    await navigateTo(`/companies/${company.id}`)
  } catch (e) {
    toast.error(getErrorMessage(e, 'No se pudo crear la empresa'))
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div>
    <AppBreadcrumbs :items="[{ label: 'Empresas', to: '/companies' }, { label: 'Nueva' }]" />
    <h1 class="text-2xl font-bold mb-6">Nueva empresa</h1>
    <div class="card bg-base-100 shadow-sm">
      <div class="card-body">
        <CompanyForm submit-label="Crear empresa" cancel-to="/companies" :saving="saving" @submit="create" />
      </div>
    </div>
  </div>
</template>
