<script setup lang="ts">
const route = useRoute()
const id = computed(() => String(route.params.id))
const toast = useToast()
const { confirm } = useConfirm()

const { data: contact, error, refresh } = await useFetch<ContactDetail>(() => `/api/contacts/${id.value}`)
const { data: companies } = await useFetch<CompanyRow[]>('/api/companies', { default: () => [] })

useHead({ title: () => contact.value?.name ?? 'Contacto' })

const breadcrumbs = computed(() => [{ label: 'Contactos', to: '/contacts' }, { label: contact.value?.name ?? '…' }])
const companyOptions = computed(() => companies.value.map((c) => ({ value: c.id, label: c.name })))

type ContactField = 'firstName' | 'lastName' | 'role' | 'companyId'

// Guarda campos desde la edición en línea; relanza el error para que el campo siga abierto
async function saveFields(body: Partial<Record<ContactField, string | null>> | { emails: ContactValue[] } | { phones: ContactValue[] }) {
  try {
    await $fetch(`/api/contacts/${id.value}`, { method: 'PATCH', body })
    await refresh()
    toast.success('Contacto actualizado')
  } catch (e) {
    toast.error(getErrorMessage(e, 'No se pudo guardar'))
    throw e
  }
}

const saveField = (field: ContactField, value: string | null) => saveFields({ [field]: value })

// Encabezado: se edita el nombre completo y se reparte entre nombre y apellidos
// según dónde cambió el texto (ver resplitFullName en shared/utils/names.ts)
function saveFullName(value: string | null) {
  if (!contact.value || !value) return Promise.resolve()
  return saveFields(resplitFullName(contact.value, value))
}

const linkOpen = ref(false)

const dealsTotal = computed(() => contact.value?.deals.reduce((n, d) => n + d.value, 0) ?? 0)
const since = computed(() => contact.value
  ? new Intl.DateTimeFormat('es-CL', { month: 'short', year: 'numeric' }).format(new Date(contact.value.createdAt))
  : '')
const initials = (name: string) => name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()

async function unlink(deal: { id: string, title: string }) {
  if (!contact.value) return
  const ok = await confirm({
    title: `¿Desvincular "${deal.title}"?`,
    message: `El deal quedará sin contacto. No se borra.`,
    confirmLabel: 'Desvincular',
  })
  if (!ok) return
  try {
    // 'as string': Nitro confunde /api/deals/${id} con /api/deals/move (solo PATCH)
    await $fetch(`/api/deals/${deal.id}` as string, { method: 'PATCH', body: { contactId: null } })
    await refresh()
    toast.success(`"${deal.title}" desvinculado`)
  } catch (e) {
    toast.error(getErrorMessage(e, 'No se pudo desvincular el deal'))
  }
}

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
    <AppBreadcrumbs v-if="error" :items="breadcrumbs" />

    <div v-if="error" class="alert alert-error">
      {{ error.statusCode === 404 ? 'El contacto no existe.' : 'No se pudo cargar el contacto.' }}
    </div>

    <template v-else-if="contact">
      <!-- Encabezado como en deal: nombre + cifras, luego datos clave + acciones -->
      <header class="card bg-base-100 mb-3.5">
        <div class="card-body head">
          <AppBreadcrumbs class="crumbs-in" :items="breadcrumbs" />
          <div class="row">
            <h1 class="flex items-center gap-4">
              <span class="avatar-big" aria-hidden="true">{{ initials(contact.name) }}</span>
              <InlineField :value="contact.name" required input-class="input-lg text-2xl font-bold" :save="saveFullName" />
            </h1>
            <dl class="figures">
              <div>
                <dt>Deals</dt>
                <dd>{{ contact.deals.length }}</dd>
              </div>
              <div>
                <dt>Valor</dt>
                <dd :title="formatMoney(dealsTotal)">{{ formatMoney(dealsTotal) }}</dd>
              </div>
              <div>
                <dt>Contacto desde</dt>
                <dd>{{ since }}</dd>
              </div>
            </dl>
          </div>

          <div class="row row-2">
            <p class="sub">
              <span v-if="contact.role" class="badge badge-soft badge-primary badge-sm font-semibold">{{ contact.role }}</span>
              <template v-if="contact.company">
                <span class="opacity-50">·</span>
                <NuxtLink :to="`/companies/${contact.company.id}`" class="link link-hover">{{ contact.company.name }}</NuxtLink>
              </template>
            </p>
            <div class="flex flex-wrap gap-2">
              <a v-if="contact.email" :href="`mailto:${contact.email}`" class="btn btn-sm">Email</a>
              <a v-if="contact.phone" :href="`tel:${phoneDigits(contact.phone)}`" class="btn btn-sm">Llamar</a>
              <button class="btn btn-sm btn-ghost text-error" @click="remove">Eliminar</button>
            </div>
          </div>
        </div>
      </header>

      <div class="layout">
        <div class="column">
          <section class="card bg-base-100 shadow-sm">
            <div class="card-body">
              <dl class="facts">
                <dt>Nombre</dt>
                <dd><InlineField :value="contact.firstName" required :save="(v) => saveField('firstName', v)" /></dd>
                <dt>Apellidos</dt>
                <dd><InlineField :value="contact.lastName" placeholder="Agregar apellidos" :save="(v) => saveField('lastName', v)" /></dd>
                <dt>Cargo</dt>
                <dd><InlineField :value="contact.role" placeholder="Agregar cargo" :save="(v) => saveField('role', v)" /></dd>
                <dt>Correos</dt>
                <dd><ContactValuesField kind="email" :values="contact.emails" :save="(emails) => saveFields({ emails })" /></dd>
                <dt>Teléfonos</dt>
                <dd><ContactValuesField kind="phone" :values="contact.phones" :save="(phones) => saveFields({ phones })" /></dd>
                <dt>Creado</dt>
                <dd>{{ formatDateTime(contact.createdAt) }}</dd>
              </dl>
            </div>
          </section>

          <section class="card bg-base-100 shadow-sm">
            <div class="card-body">
              <div class="flex items-center justify-between gap-2 mb-2">
                <h2 class="font-semibold">Empresa</h2>
                <NuxtLink v-if="contact.company" :to="`/companies/${contact.company.id}`" class="btn btn-xs btn-ghost">Ver ficha ↗</NuxtLink>
              </div>
              <div class="flex items-center gap-3">
                <span v-if="contact.company" class="logo">{{ initials(contact.company.name) }}</span>
                <div class="font-semibold min-w-0 flex-1">
                  <InlineSelect
                    :value="contact.companyId"
                    :options="companyOptions"
                    empty-label="Sin empresa"
                    placeholder="Asignar empresa"
                    :save="(v) => saveField('companyId', v)"
                  />
                </div>
              </div>
              <dl v-if="contact.company" class="facts mt-3">
                <dt>Industria</dt><dd>{{ contact.company.industry ?? '—' }}</dd>
                <dt>Sitio web</dt>
                <dd class="break-all">
                  <a v-if="contact.company.website" :href="contact.company.website" target="_blank" rel="noopener" class="link link-hover">{{ contact.company.website }}</a>
                  <span v-else>—</span>
                </dd>
                <dt>Correo</dt>
                <dd class="break-all">
                  <a v-if="contact.company.email" :href="`mailto:${contact.company.email}`" class="link link-hover">{{ contact.company.email }}</a>
                  <span v-else>—</span>
                </dd>
                <dt>Teléfono</dt>
                <dd>
                  <a v-if="contact.company.phone" :href="`tel:${contact.company.phone}`" class="link link-hover">{{ contact.company.phone }}</a>
                  <span v-else>—</span>
                </dd>
                <dt>Dirección</dt><dd>{{ contact.company.address ?? '—' }}</dd>
              </dl>
              <p v-else class="text-sm opacity-60 mt-1">Este contacto no pertenece a ninguna empresa.</p>
            </div>
          </section>

          <section class="card bg-base-100 shadow-sm">
            <div class="card-body">
              <div class="flex items-center justify-between gap-2 mb-2">
                <h2 class="font-semibold">Deals <span class="opacity-50 font-normal">({{ contact.deals.length }})</span></h2>
                <button class="btn btn-xs btn-ghost" @click="linkOpen = true">+ Vincular</button>
              </div>
              <p v-if="contact.deals.length === 0" class="text-sm opacity-60">
                Sin deals.
                <button class="link" @click="linkOpen = true">Vincular uno</button>
              </p>
              <ul v-else class="items">
                <li v-for="deal in contact.deals" :key="deal.id" class="item bg-base-200">
                  <NuxtLink :to="`/deals/${deal.id}`" class="item-link">
                    <span class="font-medium truncate">{{ deal.title }}</span>
                    <span class="badge badge-sm shrink-0" :class="deal.stage.color">{{ deal.stage.name }}</span>
                    <span class="font-mono text-sm ml-auto shrink-0">{{ formatMoney(deal.value) }}</span>
                  </NuxtLink>
                  <button class="btn btn-xs btn-ghost btn-square" title="Desvincular del contacto" :aria-label="`Desvincular ${deal.title}`" @click="unlink(deal)">✕</button>
                </li>
              </ul>
            </div>
          </section>
        </div>

        <section class="card bg-base-100 shadow-sm">
          <div class="card-body">
            <p class="text-xs opacity-60 -mb-1">Incluye las notas de los deals de este contacto.</p>
            <NotesPanel :url="`/api/contacts/${contact.id}/notes`" show-source />
          </div>
        </section>
      </div>

      <DealLinkDrawer
        :open="linkOpen"
        :contact-id="contact.id"
        :contact-name="contact.name"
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

.avatar-big {
  display: grid;
  flex-shrink: 0;
  place-items: center;
  width: 3.5rem;
  height: 3.5rem;
  border-radius: 9999px;
  background: linear-gradient(135deg, var(--color-primary), var(--color-secondary));
  color: #fff;
  font-size: 1.125rem;
  font-weight: 650;
  letter-spacing: 0;
}

.logo {
  display: grid;
  flex-shrink: 0;
  place-items: center;
  width: 2.25rem;
  height: 2.25rem;
  border-radius: 0.5rem;
  background: var(--color-base-content);
  color: var(--color-base-100);
  font-size: 0.75rem;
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

.column {
  display: flex;
  flex-direction: column;
  gap: 0.875rem;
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
