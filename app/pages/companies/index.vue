<script setup lang="ts">
// #############
// Imports
// #############
import type { TableColumn } from '~/utils/table'

// #############
// Composables
// #############
useHead({ title: 'Empresas' })

// #############
// Constantes
// #############
const COLUMNS: TableColumn<CompanyRow>[] = [
  { key: 'name', label: 'Nombre', value: (c) => c.name },
  { key: 'industry', label: 'Industria', value: (c) => c.industry },
  { key: 'size', label: 'Tamaño', value: (c) => (c.size ? COMPANY_SIZES[c.size as keyof typeof COMPANY_SIZES] ?? c.size : null), sortValue: (c) => sizeRank(c.size), hidden: true },
  { key: 'website', label: 'Sitio web', value: (c) => c.website },
  { key: 'email', label: 'Email', value: (c) => c.email, hidden: true },
  { key: 'phone', label: 'Teléfono', value: (c) => c.phone, hidden: true },
  { key: 'contacts', label: 'Contactos', value: (c) => c.contactCount, align: 'right', mono: true },
  { key: 'deals', label: 'Deals', value: (c) => c.dealCount, align: 'right', mono: true },
  { key: 'created', label: 'Creada', value: (c) => formatShortDate(c.createdAt), sortValue: (c) => c.createdAt, hidden: true },
]

// #############
// Carga de datos
// #############
const { data: companies, error } = await useCompanyList()
const { search, rules, activeView, activeRules, ctx, dirty, filtering, resetRules } = await useListFilters('companies')

// #############
// Computed
// #############
const filtered = computed(() => {
  return filterRows(companies.value, activeRules.value, COMPANY_FILTER_FIELDS, ctx.value)
    .filter((c) => matchesSearch(search.value, [c.name, c.industry, c.website]))
})

// #############
// Funciones
// #############
/** Tamaño en el orden de COMPANY_SIZES (de menos a más personas) para ordenar. */
// Se usa en COLUMNS solo al ordenar (después de inicializar), así que puede declararse aquí
const sizeRank = (size: string | null) => {
  if (!size) return null
  const index = Object.keys(COMPANY_SIZES).indexOf(size)
  return index === -1 ? null : index
}
</script>

<template>
  <div>
    <header class="flex flex-wrap items-center justify-between gap-4 mb-6">
      <h1 class="text-2xl font-bold">
        Empresas
        <span v-if="activeView.id !== DEFAULT_VIEWS.companies[0]!.id" class="view-name">· {{ activeView.name }}</span>
      </h1>
      <NuxtLink to="/companies/new" class="btn btn-sm btn-primary">+ Nueva empresa</NuxtLink>
    </header>

    <div v-if="error" class="alert alert-error">No se pudieron cargar las empresas.</div>

    <AppDataTable
      v-else
      :rows="filtered"
      :columns="COLUMNS"
      prefs-key="companies"
      :empty-text="filtering ? 'Ninguna empresa coincide con los filtros.' : 'No hay empresas todavía.'"
    >
      <template #toolbar>
        <AppListToolbar
          v-model:search="search"
          v-model:rules="rules"
          resource="companies"
          :active-view="activeView"
          :active-rules="activeRules"
          :dirty="dirty"
          placeholder="Buscar por nombre, industria o sitio web"
          @reset="resetRules"
        />
      </template>

      <template #cell-name="{ row }">
        <NuxtLink :to="`/companies/${row.id}`" class="link link-hover font-medium">{{ row.name }}</NuxtLink>
      </template>
      <template #cell-website="{ row }">
        <a v-if="row.website" :href="row.website" target="_blank" rel="noopener" class="link">{{ row.website }}</a>
        <span v-else>—</span>
      </template>
    </AppDataTable>
  </div>
</template>

<style scoped>
.view-name {
  font-weight: 500;
  opacity: 0.55;
}
</style>
