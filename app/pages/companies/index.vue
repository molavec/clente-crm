<script setup lang="ts">
// #############
// Composables
// #############
useHead({ title: 'Empresas' })

// #############
// Estado reactivo
// #############
const search = ref('')

// #############
// Carga de datos
// #############
const { data: companies, error } = await useCompanyList()

// #############
// Computed
// #############
const filtered = computed(() => {
  return companies.value.filter((c) => matchesSearch(search.value, [c.name, c.industry, c.website]))
})
</script>

<template>
  <div>
    <header class="flex flex-wrap items-center justify-between gap-4 mb-6">
      <h1 class="text-2xl font-bold">Empresas</h1>
      <div class="flex flex-wrap gap-2 grow justify-end">
        <input v-model="search" type="search" class="input input-sm search" placeholder="Buscar por nombre, industria o sitio web">
        <NuxtLink to="/companies/new" class="btn btn-sm btn-primary">+ Nueva empresa</NuxtLink>
      </div>
    </header>

    <div v-if="error" class="alert alert-error">No se pudieron cargar las empresas.</div>

    <div v-else class="overflow-x-auto rounded-box bg-base-100 shadow-sm">
      <table class="table table-zebra">
        <thead>
          <tr>
            <th>Nombre</th>
            <th>Industria</th>
            <th>Sitio web</th>
            <th class="text-right">Contactos</th>
            <th class="text-right">Deals</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="company in filtered" :key="company.id" class="hover">
            <td class="font-medium">
              <NuxtLink :to="`/companies/${company.id}`" class="link link-hover">{{ company.name }}</NuxtLink>
            </td>
            <td>{{ company.industry ?? '—' }}</td>
            <td>
              <a v-if="company.website" :href="company.website" target="_blank" rel="noopener" class="link">
                {{ company.website }}
              </a>
              <span v-else>—</span>
            </td>
            <td class="text-right font-mono">{{ company.contactCount }}</td>
            <td class="text-right font-mono">{{ company.dealCount }}</td>
          </tr>
          <tr v-if="filtered.length === 0">
            <td colspan="5" class="empty">
              {{ search ? 'Ninguna empresa coincide con la búsqueda.' : 'No hay empresas todavía.' }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.search {
  width: 100%;
  max-width: 22rem;
}

.empty {
  text-align: center;
  opacity: 0.6;
  padding-block: 2rem;
}
</style>
