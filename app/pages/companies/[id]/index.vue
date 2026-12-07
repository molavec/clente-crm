<script setup lang="ts">
const route = useRoute()
const id = computed(() => String(route.params.id))
const toast = useToast()
const { confirm } = useConfirm()

const { data: company, error } = await useFetch<CompanyDetail>(() => `/api/companies/${id.value}`)

useHead({ title: () => company.value?.name ?? 'Empresa' })

async function remove() {
  if (!company.value) return
  const n = company.value.contacts.length
  const ok = await confirm({
    title: `¿Eliminar "${company.value.name}"?`,
    message: [
      n > 0 ? `Sus ${n} contacto(s) quedarán sin empresa (no se borran).` : '',
      'Las notas de la empresa se borrarán. Esta acción no se puede deshacer.',
    ].filter(Boolean).join('\n'),
    confirmLabel: 'Eliminar',
    danger: true,
  })
  if (!ok) return
  try {
    await $fetch(`/api/companies/${id.value}`, { method: 'DELETE' })
    toast.success(`Empresa "${company.value.name}" eliminada`)
    await navigateTo('/companies')
  } catch (e) {
    toast.error(getErrorMessage(e, 'No se pudo eliminar la empresa'))
  }
}
</script>

<template>
  <div>
    <AppBreadcrumbs :items="[{ label: 'Empresas', to: '/companies' }, { label: company?.name ?? '…' }]" />

    <div v-if="error" class="alert alert-error">
      {{ error.statusCode === 404 ? 'La empresa no existe.' : 'No se pudo cargar la empresa.' }}
    </div>

    <template v-else-if="company">
      <header class="flex flex-wrap items-center justify-between gap-4 mb-6">
        <h1 class="text-2xl font-bold">{{ company.name }}</h1>
        <div class="flex flex-wrap gap-2">
          <NuxtLink :to="{ path: '/contacts/new', query: { companyId: company.id } }" class="btn btn-sm">+ Contacto</NuxtLink>
          <NuxtLink :to="`/companies/${company.id}/edit`" class="btn btn-sm">Editar</NuxtLink>
          <button class="btn btn-sm btn-error btn-outline" @click="remove">Eliminar</button>
        </div>
      </header>

      <div class="layout">
        <section class="card bg-base-100 shadow-sm">
          <div class="card-body gap-4">
            <dl class="facts">
              <dt>Industria</dt>
              <dd>{{ company.industry ?? '—' }}</dd>
              <dt>Sitio web</dt>
              <dd>
                <a v-if="company.website" :href="company.website" target="_blank" rel="noopener" class="link">
                  {{ company.website }}
                </a>
                <span v-else>—</span>
              </dd>
              <dt>Creada</dt>
              <dd>{{ formatDateTime(company.createdAt) }}</dd>
            </dl>

            <div>
              <h2 class="font-semibold mb-2">Contactos <span class="opacity-50 font-normal">({{ company.contacts.length }})</span></h2>
              <p v-if="company.contacts.length === 0" class="text-sm opacity-60">
                Sin contactos.
                <NuxtLink :to="{ path: '/contacts/new', query: { companyId: company.id } }" class="link">Agregar uno</NuxtLink>
              </p>
              <ul v-else class="items">
                <li v-for="contact in company.contacts" :key="contact.id">
                  <NuxtLink :to="`/contacts/${contact.id}`" class="item bg-base-200">
                    <span class="font-medium">{{ contact.name }}</span>
                    <span class="text-sm opacity-60">{{ contact.email }}</span>
                    <span class="badge badge-sm badge-ghost ml-auto">{{ contact.dealCount }} deals</span>
                  </NuxtLink>
                </li>
              </ul>
            </div>
          </div>
        </section>

        <section class="card bg-base-100 shadow-sm">
          <div class="card-body">
            <NotesPanel :url="`/api/companies/${company.id}/notes`" />
          </div>
        </section>
      </div>
    </template>
  </div>
</template>

<style scoped>
.layout {
  display: grid;
  gap: 1.5rem;
  grid-template-columns: minmax(0, 1fr);
}

@media (min-width: 1024px) {
  .layout {
    grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
    align-items: start;
  }
}

.facts {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 0.375rem 1rem;
  font-size: 0.875rem;
}

.facts dt {
  opacity: 0.6;
}

.items {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}

.item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 0.75rem;
  border-radius: var(--radius-field);
}

.item:hover {
  background-color: var(--color-base-300);
}
</style>
