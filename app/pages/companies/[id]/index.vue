<script setup lang="ts">
const route = useRoute()
const id = computed(() => String(route.params.id))
const toast = useToast()
const { confirm } = useConfirm()

const { data: company, error, refresh } = await useFetch<CompanyDetail>(() => `/api/companies/${id.value}`)

useHead({ title: () => company.value?.name ?? 'Empresa' })

type CompanyField = 'name' | 'website' | 'industry' | 'address'

// Guarda campos desde la edición en línea; relanza el error para que el campo siga abierto
async function saveFields(body: Partial<Record<CompanyField, string | null>> | { emails: string[] } | { phones: string[] }) {
  try {
    await $fetch(`/api/companies/${id.value}`, { method: 'PATCH', body })
    await refresh()
    toast.success('Empresa actualizada')
  } catch (e) {
    toast.error(getErrorMessage(e, 'No se pudo guardar'))
    throw e
  }
}

const saveField = (field: CompanyField, value: string | null) => saveFields({ [field]: value })

const linkOpen = ref(false)

const dealCount = computed(() => company.value?.deals.length ?? 0)
const dealsTotal = computed(() => company.value?.deals.reduce((n, d) => n + d.value, 0) ?? 0)
const since = computed(() => company.value
  ? new Intl.DateTimeFormat('es-CL', { month: 'short', year: 'numeric' }).format(new Date(company.value.createdAt))
  : '')
const initials = (name: string) => name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()
const host = (url: string) => url.replace(/^https?:\/\//, '').replace(/\/$/, '')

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
    <AppBreadcrumbs v-if="error" :items="[{ label: 'Empresas', to: '/companies' }, { label: company?.name ?? '…' }]" />

    <div v-if="error" class="alert alert-error">
      {{ error.statusCode === 404 ? 'La empresa no existe.' : 'No se pudo cargar la empresa.' }}
    </div>

    <template v-else-if="company">
      <!-- Encabezado como en deal: nombre + cifras, luego datos clave + acciones -->
      <header class="card bg-base-100 mb-3.5">
        <div class="card-body head">
          <AppBreadcrumbs class="crumbs-in" :items="[{ label: 'Empresas', to: '/companies' }, { label: company?.name ?? '…' }]" />
          <div class="row">
            <h1>
              <InlineField :value="company.name" required input-class="input-lg text-2xl font-bold" :save="(v) => saveField('name', v)" />
            </h1>
            <dl class="figures">
              <div>
                <dt>Contactos</dt>
                <dd>{{ company.contacts.length }}</dd>
              </div>
              <div>
                <dt>Deals</dt>
                <dd>{{ dealCount }}</dd>
              </div>
              <div>
                <dt>Cliente desde</dt>
                <dd>{{ since }}</dd>
              </div>
            </dl>
          </div>

          <div class="row row-2">
            <p class="sub">
              <span class="logo">{{ initials(company.name) }}</span>
              <span v-if="company.industry" class="badge badge-soft badge-primary badge-sm font-semibold">{{ company.industry }}</span>
              <template v-if="company.website">
                <span class="opacity-50">·</span>
                <a :href="company.website" target="_blank" rel="noopener" class="link link-hover">{{ host(company.website) }}</a>
              </template>
            </p>
            <div class="flex flex-wrap gap-2">
              <a v-if="company.email" :href="`mailto:${company.email}`" class="btn btn-sm">Email</a>
              <a v-if="company.phone" :href="`tel:${phoneDigits(company.phone)}`" class="btn btn-sm">Llamar</a>
              <button class="btn btn-sm btn-ghost text-error" @click="remove">Eliminar</button>
            </div>
          </div>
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
                <dt>Correos</dt>
                <dd><ContactValuesField kind="email" :typed="false" :values="company.emails" :save="(emails) => saveFields({ emails })" /></dd>
                <dt>Teléfonos</dt>
                <dd><ContactValuesField kind="phone" :typed="false" :values="company.phones" :save="(phones) => saveFields({ phones })" /></dd>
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
                <button class="btn btn-xs btn-ghost" @click="linkOpen = true">+ Vincular</button>
              </div>
              <p v-if="company.contacts.length === 0" class="text-sm opacity-60">
                Sin contactos.
                <button class="link" @click="linkOpen = true">Vincular uno</button>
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

          <section class="card bg-base-100 shadow-sm">
            <div class="card-body">
              <div class="flex items-center justify-between gap-2 mb-2">
                <h2 class="font-semibold">Deals <span class="opacity-50 font-normal">({{ company.deals.length }})</span></h2>
                <span v-if="company.deals.length" class="text-sm font-mono opacity-70">{{ formatMoney(dealsTotal) }}</span>
              </div>
              <p v-if="company.deals.length === 0" class="text-sm opacity-60">
                Sin deals. Se muestran los deals de los contactos de la empresa.
              </p>
              <ul v-else class="items">
                <li v-for="deal in company.deals" :key="deal.id">
                  <NuxtLink :to="`/deals/${deal.id}`" class="item deal bg-base-200">
                    <span class="min-w-0">
                      <span class="block font-medium truncate">{{ deal.title }}</span>
                      <span class="block text-xs opacity-60 truncate">{{ deal.contact.name }}</span>
                    </span>
                    <span class="badge badge-sm" :class="deal.stage.color">{{ deal.stage.name }}</span>
                    <span class="font-mono text-sm">{{ formatMoney(deal.value) }}</span>
                  </NuxtLink>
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
      <ContactLinkDrawer
        :open="linkOpen"
        :company-id="company.id"
        :company-name="company.name"
        @close="linkOpen = false"
        @linked="refresh()"
      />
    </template>
  </div>
</template>

<style scoped>
/* Migas dentro del encabezado: sin el aire que traen por defecto */
.head .crumbs-in {
  margin: -0.5rem 0 0.25rem;
  padding-block: 0;
}

.head {
  padding: 1.75rem;
}

.row {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1rem 2.5rem;
}

.row h1 {
  flex: 1 1 22rem;
  min-width: 0;
  font-size: clamp(1.75rem, 3.5vw, 2.5rem);
  font-weight: 650;
  line-height: 1.1;
  letter-spacing: -0.035em;
}

.row-2 {
  align-items: center;
  margin-top: 0.5rem;
}

.sub {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  color: color-mix(in oklab, var(--color-base-content) 65%, transparent);
}

.logo {
  display: grid;
  place-items: center;
  width: 1.5rem;
  height: 1.5rem;
  border-radius: 0.4rem;
  background: var(--color-base-content);
  color: var(--color-base-100);
  font-size: 0.625rem;
  font-weight: 700;
}

.figures {
  display: grid;
  grid-template-columns: repeat(3, auto);
}

.figures > div {
  padding: 0 clamp(0.875rem, 2vw, 1.5rem);
  border-left: 1px solid var(--color-base-300);
}

.figures > div:first-child {
  padding-left: 0;
  border-left: 0;
}

.figures > div:last-child {
  padding-right: 0;
}

.figures dt {
  font-size: 0.75rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  opacity: 0.6;
}

.figures dd {
  margin-top: 0.25rem;
  font-size: 1.25rem;
  font-weight: 600;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.column {
  display: flex;
  flex-direction: column;
  gap: 0.875rem;
}

.layout {
  display: grid;
  gap: 0.875rem;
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

.deal {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto;
  gap: 0.75rem;
}

.item-link {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 0.5rem;
  min-width: 0;
}
</style>
