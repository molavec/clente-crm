<script setup lang="ts">
const route = useRoute()
const id = computed(() => String(route.params.id))
const toast = useToast()
const { confirm } = useConfirm()

const { data: contact, error } = await useFetch<ContactDetail>(() => `/api/contacts/${id.value}`)

useHead({ title: () => contact.value?.name ?? 'Contacto' })

async function remove() {
  if (!contact.value) return
  const n = contact.value.deals.length
  const ok = await confirm({
    title: `¿Eliminar a "${contact.value.name}"?`,
    message: [
      n > 0 ? `Sus ${n} deal(s) quedarán sin contacto (no se borran).` : '',
      'Las notas del contacto se borrarán. Esta acción no se puede deshacer.',
    ].filter(Boolean).join('\n'),
    confirmLabel: 'Eliminar',
    danger: true,
  })
  if (!ok) return
  try {
    await $fetch(`/api/contacts/${id.value}`, { method: 'DELETE' })
    toast.success(`Contacto "${contact.value.name}" eliminado`)
    await navigateTo('/contacts')
  } catch (e) {
    toast.error(getErrorMessage(e, 'No se pudo eliminar el contacto'))
  }
}
</script>

<template>
  <div>
    <AppBreadcrumbs :items="[{ label: 'Contactos', to: '/contacts' }, { label: contact?.name ?? '…' }]" />

    <div v-if="error" class="alert alert-error">
      {{ error.statusCode === 404 ? 'El contacto no existe.' : 'No se pudo cargar el contacto.' }}
    </div>

    <template v-else-if="contact">
      <header class="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 class="text-2xl font-bold">{{ contact.name }}</h1>
          <NuxtLink v-if="contact.company" :to="`/companies/${contact.company.id}`" class="link link-hover opacity-70">
            {{ contact.company.name }}
          </NuxtLink>
        </div>
        <div class="flex flex-wrap gap-2">
          <NuxtLink :to="{ path: '/deals/new', query: { contactId: contact.id } }" class="btn btn-sm">+ Deal</NuxtLink>
          <NuxtLink :to="`/contacts/${contact.id}/edit`" class="btn btn-sm">Editar</NuxtLink>
          <button class="btn btn-sm btn-error btn-outline" @click="remove">Eliminar</button>
        </div>
      </header>

      <div class="layout">
        <section class="card bg-base-100 shadow-sm">
          <div class="card-body gap-4">
            <dl class="facts">
              <dt>Email</dt>
              <dd>
                <a v-if="contact.email" :href="`mailto:${contact.email}`" class="link">{{ contact.email }}</a>
                <span v-else>—</span>
              </dd>
              <dt>Teléfono</dt>
              <dd>
                <a v-if="contact.phone" :href="`tel:${contact.phone}`" class="link">{{ contact.phone }}</a>
                <span v-else>—</span>
              </dd>
              <dt>Empresa</dt>
              <dd>
                <NuxtLink v-if="contact.company" :to="`/companies/${contact.company.id}`" class="link">
                  {{ contact.company.name }}
                </NuxtLink>
                <span v-else>—</span>
              </dd>
              <dt>Creado</dt>
              <dd>{{ formatDateTime(contact.createdAt) }}</dd>
            </dl>

            <div>
              <h2 class="font-semibold mb-2">Deals <span class="opacity-50 font-normal">({{ contact.deals.length }})</span></h2>
              <p v-if="contact.deals.length === 0" class="text-sm opacity-60">
                Sin deals.
                <NuxtLink :to="{ path: '/deals/new', query: { contactId: contact.id } }" class="link">Crear uno</NuxtLink>
              </p>
              <ul v-else class="items">
                <li v-for="deal in contact.deals" :key="deal.id">
                  <NuxtLink :to="`/deals/${deal.id}`" class="item bg-base-200">
                    <span class="font-medium">{{ deal.title }}</span>
                    <span class="badge badge-sm" :class="deal.stage.color">{{ deal.stage.name }}</span>
                    <span class="font-mono text-sm ml-auto">{{ formatMoney(deal.value) }}</span>
                  </NuxtLink>
                </li>
              </ul>
            </div>
          </div>
        </section>

        <section class="card bg-base-100 shadow-sm">
          <div class="card-body">
            <p class="text-xs opacity-60 -mb-1">Incluye las notas de los deals de este contacto.</p>
            <NotesPanel :url="`/api/contacts/${contact.id}/notes`" show-source />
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
