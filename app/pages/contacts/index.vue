<script setup lang="ts">
// #############
// Imports
// #############
import type { TableColumn } from '~/utils/table'

// #############
// Composables
// #############
useHead({ title: 'Contactos' })

// #############
// Constantes
// #############
const COLUMNS: TableColumn<ContactRow>[] = [
  { key: 'name', label: 'Nombre', value: (c) => c.name },
  { key: 'email', label: 'Email', value: (c) => c.email },
  { key: 'phone', label: 'Teléfono', value: (c) => c.phone },
  { key: 'company', label: 'Empresa', value: (c) => c.company?.name },
  { key: 'role', label: 'Cargo', value: (c) => c.role, hidden: true },
  { key: 'deals', label: 'Deals', value: (c) => c.dealCount, align: 'right', mono: true },
  { key: 'created', label: 'Creado', value: (c) => formatShortDate(c.createdAt), sortValue: (c) => c.createdAt, hidden: true },
]

// #############
// Carga de datos
// #############
const { data: contacts, error } = await useContactList()
const { search, rules, activeView, activeRules, ctx, dirty, filtering, resetRules } = await useListFilters('contacts')

// #############
// Computed
// #############
const filtered = computed(() => {
  // Búsqueda por palabras, sin importar mayúsculas, tildes ni orden ("perez jose" → José Pérez)
  return filterRows(contacts.value, activeRules.value, CONTACT_FILTER_FIELDS, ctx.value)
    .filter((c) => matchesSearch(search.value, [c.name, ...c.emails.map((e) => e.value), ...c.phones.map((p) => p.value), c.company?.name]))
})
</script>

<template>
  <div>
    <header class="flex flex-wrap items-center justify-between gap-4 mb-6">
      <h1 class="text-2xl font-bold">
        Contactos
        <span v-if="activeView.id !== DEFAULT_VIEWS.contacts[0]!.id" class="view-name">· {{ activeView.name }}</span>
      </h1>
      <NuxtLink to="/contacts/new" class="btn btn-sm btn-primary">+ Nuevo contacto</NuxtLink>
    </header>

    <div v-if="error" class="alert alert-error">No se pudieron cargar los contactos.</div>

    <AppDataTable
      v-else
      :rows="filtered"
      :columns="COLUMNS"
      prefs-key="contacts"
      :empty-text="filtering ? 'Ningún contacto coincide con los filtros.' : 'No hay contactos todavía.'"
    >
      <template #toolbar>
        <AppListToolbar
          v-model:search="search"
          v-model:rules="rules"
          resource="contacts"
          :active-view="activeView"
          :active-rules="activeRules"
          :dirty="dirty"
          placeholder="Buscar por nombre, email, teléfono o empresa"
          @reset="resetRules"
        />
      </template>

      <template #cell-name="{ row }">
        <NuxtLink :to="`/contacts/${row.id}`" class="link link-hover font-medium">{{ row.name }}</NuxtLink>
      </template>
      <template #cell-email="{ row }">
        {{ row.email ?? '—' }}
        <span v-if="row.emails.length > 1" class="badge badge-xs badge-ghost" :title="row.emails.slice(1).map((e) => e.value).join('\n')">+{{ row.emails.length - 1 }}</span>
      </template>
      <template #cell-phone="{ row }">
        {{ row.phone ?? '—' }}
        <span v-if="row.phones.length > 1" class="badge badge-xs badge-ghost" :title="row.phones.slice(1).map((p) => p.value).join('\n')">+{{ row.phones.length - 1 }}</span>
      </template>
      <template #cell-company="{ row }">
        <NuxtLink v-if="row.company" :to="`/companies/${row.company.id}`" class="link link-hover">{{ row.company.name }}</NuxtLink>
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
