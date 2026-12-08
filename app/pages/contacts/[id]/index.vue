<script setup lang="ts">
// #############
// Composables
// #############
const route = useRoute()
const toast = useToast()
const { confirm } = useConfirm()
const contacts = useContacts()
const deals = useDeals()

// #############
// Constantes
// #############
type ContactField = 'firstName' | 'lastName' | 'role' | 'companyId'
type ContactPatch = Partial<Record<ContactField, string | null>> | { emails: ContactValue[] } | { phones: ContactValue[] }

const SINCE_FORMAT = new Intl.DateTimeFormat('es-CL', { month: 'short', year: 'numeric' })

// #############
// Estado reactivo
// #############
// Los "+" junto a las etiquetas Correos/Teléfonos abren el alta en su lista
const emailsField = ref<{ add: () => void }>()
const phonesField = ref<{ add: () => void }>()
const linkOpen = ref(false)

// #############
// Carga de datos
// #############
const { data: contact, error, refresh } = await useContact(() => String(route.params.id))
const { data: companies } = await useCompanyList()

useHead({ title: () => contact.value?.name ?? 'Contacto' })

// #############
// Computed
// #############
const crumbs = computed(() => [{ label: 'Contactos', to: '/contacts' }, { label: contact.value?.name ?? '…' }])
const companyOptions = computed(() => companies.value.map((c) => ({ value: c.id, label: c.name })))
const dealsTotal = computed(() => contact.value?.deals.reduce((n, d) => n + d.value, 0) ?? 0)
const since = computed(() => contact.value ? SINCE_FORMAT.format(new Date(contact.value.createdAt)) : '')

// #############
// Funciones
// #############
// Guarda campos desde la edición en línea; relanza el error para que el campo siga abierto
const saveFields = async (body: ContactPatch) => {
  if (!contact.value) return
  try {
    await contacts.update(contact.value.id, body)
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
const saveFullName = (value: string | null) => {
  if (!contact.value || !value) return Promise.resolve()
  return saveFields(resplitFullName(contact.value, value))
}

// #############
// Event handlers
// #############
const unlink = async (deal: { id: string, title: string }) => {
  if (!contact.value) return
  const ok = await confirm({
    title: `¿Desvincular "${deal.title}"?`,
    message: `${contact.value.name} dejará de participar en el deal. El deal no se borra.`,
    confirmLabel: 'Desvincular',
  })
  if (!ok) return
  try {
    await deals.removeContact(deal.id, contact.value.id)
    await refresh()
    toast.success(`"${deal.title}" desvinculado`)
  } catch (e) {
    toast.error(getErrorMessage(e, 'No se pudo desvincular el deal'))
  }
}

const remove = async () => {
  if (!contact.value) return
  const n = contact.value.deals.length
  const ok = await confirm({
    title: `¿Eliminar a "${contact.value.name}"?`,
    message: [
      n > 0 ? `Dejará de participar en ${n} deal(s) (los deals no se borran).` : '',
      'Las notas del contacto se borrarán. Esta acción no se puede deshacer.',
    ].filter(Boolean).join('\n'),
    confirmLabel: 'Eliminar',
    danger: true,
  })
  if (!ok) return
  try {
    await contacts.remove(contact.value.id)
    toast.success(`Contacto "${contact.value.name}" eliminado`)
    await navigateTo('/contacts')
  } catch (e) {
    toast.error(getErrorMessage(e, 'No se pudo eliminar el contacto'))
  }
}
</script>

<template>
  <div>
    <AppBreadcrumbs v-if="error" :items="crumbs" />

    <div v-if="error" class="alert alert-error">
      {{ error.statusCode === 404 ? 'El contacto no existe.' : 'No se pudo cargar el contacto.' }}
    </div>

    <template v-else-if="contact">
      <!-- Encabezado como en deal: nombre + cifras, luego datos clave + acciones -->
      <DetailHeader class="mb-3.5" :crumbs="crumbs">
        <template #title>
          <span class="flex items-center gap-4">
            <AppAvatar :name="contact.name" size="lg" tone="gradient" />
            <InlineField :value="contact.name" required input-class="input-lg text-2xl font-bold" :save="saveFullName" />
          </span>
        </template>
        <template #figures>
          <DetailFigures>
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
          </DetailFigures>
        </template>
        <template #meta>
          <span v-if="contact.role" class="badge badge-soft badge-primary badge-sm font-semibold">{{ contact.role }}</span>
          <template v-if="contact.company">
            <span class="opacity-50">·</span>
            <NuxtLink :to="`/companies/${contact.company.id}`" class="link link-hover">{{ contact.company.name }}</NuxtLink>
          </template>
        </template>
        <template #actions>
          <a v-if="contact.email" :href="`mailto:${contact.email}`" class="btn btn-sm">Email</a>
          <a v-if="contact.phone" :href="`tel:${phoneDigits(contact.phone)}`" class="btn btn-sm">Llamar</a>
          <button class="btn btn-sm btn-ghost text-error" @click="remove">Eliminar</button>
        </template>
      </DetailHeader>

      <div class="layout">
        <div class="column">
          <section class="card bg-base-100 shadow-sm">
            <div class="card-body">
              <dl class="fact-list">
                <div>
                  <dt>Nombre</dt>
                  <dd><InlineField :value="contact.firstName" required :save="(v) => saveField('firstName', v)" /></dd>
                </div>
                <div>
                  <dt>Apellidos</dt>
                  <dd><InlineField :value="contact.lastName" placeholder="Agregar apellidos" :save="(v) => saveField('lastName', v)" /></dd>
                </div>
                <div>
                  <dt>Cargo</dt>
                  <dd><InlineField :value="contact.role" placeholder="Agregar cargo" :save="(v) => saveField('role', v)" /></dd>
                </div>
                <div>
                  <dt class="fact-action">
                    Correos
                    <button type="button" class="btn btn-xs btn-ghost btn-square" title="Agregar correo" aria-label="Agregar correo" @click="emailsField?.add()">+</button>
                  </dt>
                  <dd><ContactValuesField ref="emailsField" kind="email" :show-add="false" :values="contact.emails" :save="(emails) => saveFields({ emails })" /></dd>
                </div>
                <div>
                  <dt class="fact-action">
                    Teléfonos
                    <button type="button" class="btn btn-xs btn-ghost btn-square" title="Agregar teléfono" aria-label="Agregar teléfono" @click="phonesField?.add()">+</button>
                  </dt>
                  <dd><ContactValuesField ref="phonesField" kind="phone" :show-add="false" :values="contact.phones" :save="(phones) => saveFields({ phones })" /></dd>
                </div>
                <div>
                  <dt>Creado</dt>
                  <dd>{{ formatDateTime(contact.createdAt) }}</dd>
                </div>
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
                <AppAvatar v-if="contact.company" :name="contact.company.name" shape="square" tone="neutral" />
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
              <dl v-if="contact.company" class="fact-list mt-4">
                <div>
                  <dt>Industria</dt>
                  <dd>{{ contact.company.industry ?? '—' }}</dd>
                </div>
                <div>
                  <dt>Sitio web</dt>
                  <dd>
                    <a v-if="contact.company.website" :href="contact.company.website" target="_blank" rel="noopener" class="link link-hover">{{ contact.company.website }}</a>
                    <span v-else>—</span>
                  </dd>
                </div>
                <div>
                  <dt>Correos</dt>
                  <dd><ContactValuesList kind="email" :values="contact.company.emails" /></dd>
                </div>
                <div>
                  <dt>Teléfonos</dt>
                  <dd><ContactValuesList kind="phone" :values="contact.company.phones" /></dd>
                </div>
                <div>
                  <dt>Dirección</dt>
                  <dd>{{ contact.company.address ?? '—' }}</dd>
                </div>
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
                    <span class="badge badge-sm shrink-0" :class="stageBadgeClass(deal.stage.outcome)">{{ deal.stage.name }}</span>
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
        :linked-deal-ids="contact.deals.map((d) => d.id)"
        @close="linkOpen = false"
        @linked="refresh()"
      />
    </template>
  </div>
</template>

<style scoped>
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
