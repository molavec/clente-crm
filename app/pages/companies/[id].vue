<script setup lang="ts">
const route = useRoute()
const id = computed(() => String(route.params.id))

const { data: company, error } = await useFetch<CompanyDetail>(() => `/api/companies/${id.value}`)

useHead({ title: () => company.value?.name ?? 'Empresa' })
</script>

<template>
  <div>
    <NuxtLink to="/companies" class="btn btn-sm btn-ghost mb-4">← Empresas</NuxtLink>

    <div v-if="error" class="alert alert-error">
      {{ error.statusCode === 404 ? 'La empresa no existe.' : 'No se pudo cargar la empresa.' }}
    </div>

    <div v-else-if="company" class="layout">
      <section class="card bg-base-100 shadow-sm">
        <div class="card-body gap-4">
          <h1 class="text-2xl font-bold">{{ company.name }}</h1>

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
          </dl>

          <div>
            <h2 class="font-semibold mb-2">Contactos <span class="opacity-50 font-normal">({{ company.contacts.length }})</span></h2>
            <p v-if="company.contacts.length === 0" class="text-sm opacity-60">Sin contactos.</p>
            <ul v-else class="contacts">
              <li v-for="contact in company.contacts" :key="contact.id">
                <NuxtLink :to="`/contacts/${contact.id}`" class="contact bg-base-200">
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

.contacts {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}

.contact {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 0.75rem;
  border-radius: var(--radius-field);
}

.contact:hover {
  background-color: var(--color-base-300);
}
</style>
