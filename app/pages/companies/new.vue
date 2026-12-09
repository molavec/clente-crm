<script setup lang="ts">
// #############
// Imports
// #############
import type { CompanyFormValue } from '~/components/company/CompanyForm.vue'

// #############
// Composables
// #############
useHead({ title: 'Nueva empresa' })

const toast = useToast()
const companies = useCompanies()

// #############
// Estado reactivo
// #############
const saving = ref(false)

// #############
// Event handlers
// #############
const create = async (value: CompanyFormValue) => {
  saving.value = true
  try {
    const company = await companies.create({ ...value })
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
