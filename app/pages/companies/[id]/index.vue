<script setup lang="ts">
const route = useRoute()
const id = computed(() => String(route.params.id))
const toast = useToast()
const { confirm } = useConfirm()

const { data: company, error, refresh } = await useFetch<CompanyDetail>(() => `/api/companies/${id.value}`)

useHead({ title: () => company.value?.name ?? 'Empresa' })

// Guarda un campo desde la edición en línea; relanza el error para que el campo siga abierto
async function saveField(field: 'name' | 'website' | 'industry' | 'email' | 'phone' | 'address', value: string | null) {
  try {
    await $fetch(`/api/companies/${id.value}`, { method: 'PATCH', body: { [field]: value } })
    await refresh()
    toast.success('Empresa actualizada')
  } catch (e) {
    toast.error(getErrorMessage(e, 'No se pudo guardar'))
    throw e
  }
}

async function unlink(contact: { id: string, name: string }) {
  if (!company.value) return
  const ok = await confirm({
    title: `¿Desvincular a ${contact.name}?`,
    message: `Dejará de pertenecer a ${company.value.name}. El contacto no se borra.`,
    confirmLabel: 'Desvincular',
  })
  if (!ok) return
  try {
    await $fetch(`/api/contacts/${contact.id}`, { method: 'PATCH', body: { companyId: null } })
    await refresh()
    toast.success(`${contact.name} desvinculado`)
  } catch (e) {
    toast.error(getErrorMessage(e, 'No se pudo desvincular el contacto'))
  }
}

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
        <h1 class="text-2xl font-bold min-w-0 flex-1">
          <InlineField :value="company.name" required input-class="input-lg text-2xl font-bold" :save="(v) => saveField('name', v)" />
        </h1>
        <div class="flex flex-wrap gap-2">
          <button class="btn btn-sm btn-error btn-outline" @click="remove">Eliminar</button>
        </div>
      </header>

      <div class="layout">
        <div class="column">
          <section class="card bg-base-100 shadow-sm">
            <div class="card-body gap-4">
              <dl class="facts">
                <dt>Industria</dt>
                <dd><InlineField :value="company.industry" placeholder="Agregar industria" :save="(v) => saveField('industry', v)" /></dd>
                <dt>Sitio web</dt>
                <dd class="flex items-center gap-2 min-w-0">
                  <InlineField :value="company.website" type="url" placeholder="Agregar sitio web" :save="(v) => saveField('website', v)" />
                  <a v-if="company.website" :href="company.website" target="_blank" rel="noopener" class="link text-xs opacity-60 shrink-0" title="Abrir sitio">↗</a>
                </dd>
                <dt>Correo</dt>
                <dd class="flex items-center gap-2 min-w-0">
                  <InlineField :value="company.email" type="email" placeholder="Agregar correo" :save="(v) => saveField('email', v)" />
                  <a v-if="company.email" :href="`mailto:${company.email}`" class="link text-xs opacity-60 shrink-0" title="Enviar correo">✉</a>
                </dd>
                <dt>Teléfono</dt>
                <dd class="flex items-center gap-2 min-w-0">
                  <InlineField :value="company.phone" type="tel" placeholder="Agregar teléfono" :save="(v) => saveField('phone', v)" />
                  <a v-if="company.phone" :href="`tel:${company.phone}`" class="link text-xs opacity-60 shrink-0" title="Llamar">☎</a>
                </dd>
                <dt>Dirección</dt>
                <dd><InlineField :value="company.address" placeholder="Agregar dirección" :save="(v) => saveField('address', v)" /></dd>
                <dt>Creada</dt>
                <dd>{{ formatDateTime(company.createdAt) }}</dd>
              </dl>
            </div>
          </section>

          <section class="card bg-base-100 shadow-sm">
            <div class="card-body">
              <div class="flex items-center justify-between gap-2 mb-2">
                <h2 class="font-semibold">Contactos <span class="opacity-50 font-normal">({{ company.contacts.length }})</span></h2>
                <div class="flex gap-1">
                  <ContactPicker :company-id="company.id" :company-name="company.name" @linked="refresh()" />
                  <NuxtLink :to="{ path: '/contacts/new', query: { companyId: company.id } }" class="btn btn-xs btn-ghost">+ Nuevo</NuxtLink>
                </div>
              </div>
              <p v-if="company.contacts.length === 0" class="text-sm opacity-60">
                Sin contactos.
                <NuxtLink :to="{ path: '/contacts/new', query: { companyId: company.id } }" class="link">Agregar uno</NuxtLink>
              </p>
              <ul v-else class="items">
                <li v-for="contact in company.contacts" :key="contact.id" class="item bg-base-200">
                  <NuxtLink :to="`/contacts/${contact.id}`" class="item-link">
                    <span class="font-medium">{{ contact.name }}</span>
                    <span class="text-sm opacity-60 truncate">{{ contact.email }}</span>
                  </NuxtLink>
                  <span class="badge badge-sm badge-ghost">{{ contact.dealCount }} deals</span>
                  <button class="btn btn-xs btn-ghost btn-square" title="Desvincular de la empresa" :aria-label="`Desvincular a ${contact.name}`" @click="unlink(contact)">✕</button>
                </li>
              </ul>
            </div>
          </section>
        </div>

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
.column {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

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

.item-link {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 0.5rem;
  min-width: 0;
}
</style>
