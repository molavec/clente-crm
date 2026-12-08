<script setup lang="ts">
// #############
// Composables
// #############
useHead({ title: 'Contactos' })

// #############
// Estado reactivo
// #############
const search = ref('')

// #############
// Carga de datos
// #############
const { data: contacts, error } = await useContactList()

// #############
// Computed
// #############
const filtered = computed(() => {
  // Por palabras, sin importar mayúsculas, tildes ni orden ("perez jose" → José Pérez)
  return contacts.value.filter((c) => matchesSearch(search.value, [c.name, ...c.emails.map((e) => e.value), ...c.phones.map((p) => p.value), c.company?.name]))
})
</script>

<template>
  <div>
    <header class="flex flex-wrap items-center justify-between gap-4 mb-6">
      <h1 class="text-2xl font-bold">Contactos</h1>
      <div class="flex flex-wrap gap-2 grow justify-end">
        <input v-model="search" type="search" class="input input-sm search" placeholder="Buscar por nombre, email, teléfono o empresa">
        <NuxtLink to="/contacts/new" class="btn btn-sm btn-primary">+ Nuevo contacto</NuxtLink>
      </div>
    </header>

    <div v-if="error" class="alert alert-error">No se pudieron cargar los contactos.</div>

    <div v-else class="overflow-x-auto rounded-box bg-base-100 shadow-sm">
      <table class="table table-zebra">
        <thead>
          <tr>
            <th>Nombre</th>
            <th>Email</th>
            <th>Teléfono</th>
            <th>Empresa</th>
            <th class="text-right">Deals</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="contact in filtered" :key="contact.id" class="hover">
            <td class="font-medium">
              <NuxtLink :to="`/contacts/${contact.id}`" class="link link-hover">{{ contact.name }}</NuxtLink>
            </td>
            <td>
              {{ contact.email ?? '—' }}
              <span v-if="contact.emails.length > 1" class="badge badge-xs badge-ghost" :title="contact.emails.slice(1).map((e) => e.value).join('\n')">+{{ contact.emails.length - 1 }}</span>
            </td>
            <td>
              {{ contact.phone ?? '—' }}
              <span v-if="contact.phones.length > 1" class="badge badge-xs badge-ghost" :title="contact.phones.slice(1).map((p) => p.value).join('\n')">+{{ contact.phones.length - 1 }}</span>
            </td>
            <td>
              <NuxtLink v-if="contact.company" :to="`/companies/${contact.company.id}`" class="link link-hover">
                {{ contact.company.name }}
              </NuxtLink>
              <span v-else>—</span>
            </td>
            <td class="text-right font-mono">{{ contact.dealCount }}</td>
          </tr>
          <tr v-if="filtered.length === 0">
            <td colspan="5" class="empty">
              {{ search ? 'Ningún contacto coincide con la búsqueda.' : 'No hay contactos todavía.' }}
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
