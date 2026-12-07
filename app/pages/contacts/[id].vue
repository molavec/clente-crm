<script setup lang="ts">
const route = useRoute()
const id = computed(() => String(route.params.id))

const { data: contact, error } = await useFetch<ContactDetail>(() => `/api/contacts/${id.value}`)

useHead({ title: () => contact.value?.name ?? 'Contacto' })
</script>

<template>
  <div>
    <NuxtLink to="/contacts" class="btn btn-sm btn-ghost mb-4">← Contactos</NuxtLink>

    <div v-if="error" class="alert alert-error">
      {{ error.statusCode === 404 ? 'El contacto no existe.' : 'No se pudo cargar el contacto.' }}
    </div>

    <div v-else-if="contact" class="layout">
      <section class="card bg-base-100 shadow-sm">
        <div class="card-body gap-4">
          <h1 class="text-2xl font-bold">{{ contact.name }}</h1>

          <dl class="facts">
            <dt>Email</dt>
            <dd>
              <a v-if="contact.email" :href="`mailto:${contact.email}`" class="link">{{ contact.email }}</a>
              <span v-else>—</span>
            </dd>
            <dt>Teléfono</dt>
            <dd>{{ contact.phone ?? '—' }}</dd>
            <dt>Empresa</dt>
            <dd>
              <NuxtLink v-if="contact.company" :to="`/companies/${contact.company.id}`" class="link">
                {{ contact.company.name }}
              </NuxtLink>
              <span v-else>—</span>
            </dd>
          </dl>

          <div>
            <h2 class="font-semibold mb-2">Deals <span class="opacity-50 font-normal">({{ contact.deals.length }})</span></h2>
            <p v-if="contact.deals.length === 0" class="text-sm opacity-60">Sin deals.</p>
            <ul v-else class="deals">
              <li v-for="deal in contact.deals" :key="deal.id">
                <NuxtLink :to="{ path: '/deals', query: { deal: deal.id } }" class="deal bg-base-200">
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

.deals {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}

.deal {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 0.75rem;
  border-radius: var(--radius-field);
}

.deal:hover {
  background-color: var(--color-base-300);
}
</style>
