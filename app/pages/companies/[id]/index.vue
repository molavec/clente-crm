<script setup lang="ts">
// #############
// Composables
// #############
const route = useRoute()
const toast = useToast()
const { confirm } = useConfirm()
const companies = useCompanies()
const contacts = useContacts()

// #############
// Constantes
// #############
type CompanyField = 'name' | 'website' | 'industry' | 'size' | 'address'
type CompanyPatch = Partial<Record<CompanyField, string | null>> | { emails: string[] } | { phones: string[] }

const SIZE_OPTIONS = toOptions(COMPANY_SIZES)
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
const { data: company, error, refresh } = await useCompany(() => String(route.params.id))

useHead({ title: () => company.value?.name ?? 'Empresa' })

// #############
// Computed
// #############
const crumbs = computed(() => [{ label: 'Empresas', to: '/companies' }, { label: company.value?.name ?? '…' }])
const dealCount = computed(() => company.value?.deals.length ?? 0)
const dealsTotal = computed(() => company.value?.deals.reduce((n, d) => n + d.value, 0) ?? 0)
const since = computed(() => company.value ? SINCE_FORMAT.format(new Date(company.value.createdAt)) : '')

// #############
// Funciones
// #############
// Guarda campos desde la edición en línea; relanza el error para que el campo siga abierto
const saveFields = async (body: CompanyPatch) => {
  if (!company.value) return
  try {
    await companies.update(company.value.id, body)
    await refresh()
    toast.success('Empresa actualizada')
  } catch (e) {
    toast.error(getErrorMessage(e, 'No se pudo guardar'))
    throw e
  }
}

const saveField = (field: CompanyField, value: string | null) => saveFields({ [field]: value })

const host = (url: string) => url.replace(/^https?:\/\//, '').replace(/\/$/, '')

// #############
// Event handlers
// #############
const unlink = async (contact: { id: string, name: string }) => {
  if (!company.value) return
  const ok = await confirm({
    title: `¿Desvincular a ${contact.name}?`,
    message: `Dejará de pertenecer a ${company.value.name}. El contacto no se borra.`,
    confirmLabel: 'Desvincular',
  })
  if (!ok) return
  try {
    await contacts.update(contact.id, { companyId: null })
    await refresh()
    toast.success(`${contact.name} desvinculado`)
  } catch (e) {
    toast.error(getErrorMessage(e, 'No se pudo desvincular el contacto'))
  }
}

const remove = async () => {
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
    await companies.remove(company.value.id)
    toast.success(`Empresa "${company.value.name}" eliminada`)
    await navigateTo('/companies')
  } catch (e) {
    toast.error(getErrorMessage(e, 'No se pudo eliminar la empresa'))
  }
}
</script>

<template>
  <div>
    <AppBreadcrumbs v-if="error" :items="crumbs" />

    <div v-if="error" class="alert alert-error">
      {{ error.statusCode === 404 ? 'La empresa no existe.' : 'No se pudo cargar la empresa.' }}
    </div>

    <template v-else-if="company">
      <!-- Encabezado como en deal: nombre + cifras, luego datos clave + acciones -->
      <DetailHeader class="mb-3.5" :crumbs="crumbs">
        <template #title>
          <InlineField :value="company.name" required input-class="input-lg text-2xl font-bold" :save="(v) => saveField('name', v)" />
        </template>
        <template #figures>
          <DetailFigures>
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
          </DetailFigures>
        </template>
        <template #meta>
          <AppAvatar :name="company.name" shape="square" size="xs" tone="neutral" />
          <span v-if="company.industry" class="badge badge-soft badge-primary badge-sm font-semibold">{{ company.industry }}</span>
          <template v-if="company.website">
            <span class="opacity-50">·</span>
            <a :href="company.website" target="_blank" rel="noopener" class="link link-hover">{{ host(company.website) }}</a>
          </template>
        </template>
        <template #actions>
          <a v-if="company.email" :href="`mailto:${company.email}`" class="btn btn-sm">Email</a>
          <a v-if="company.phone" :href="`tel:${phoneDigits(company.phone)}`" class="btn btn-sm">Llamar</a>
          <button class="btn btn-sm btn-ghost text-error" @click="remove">Eliminar</button>
        </template>
      </DetailHeader>

      <div class="layout">
        <div class="column">
          <section class="card bg-base-100 shadow-sm">
            <div class="card-body gap-4">
              <!-- Etiqueta arriba del valor: los valores usan todo el ancho de la card -->
              <dl class="fact-list">
                <div>
                  <dt>Industria</dt>
                  <dd><InlineField :value="company.industry" placeholder="Agregar industria" :save="(v) => saveField('industry', v)" /></dd>
                </div>
                <div>
                  <dt>Personas</dt>
                  <dd><InlineSelect :value="company.size" :options="SIZE_OPTIONS" empty-label="Sin definir" placeholder="Agregar tamaño" :save="(v) => saveField('size', v)" /></dd>
                </div>
                <div>
                  <dt>Sitio web</dt>
                  <dd class="flex items-center gap-2 min-w-0">
                    <InlineField :value="company.website" type="url" placeholder="Agregar sitio web" :save="(v) => saveField('website', v)" />
                    <a v-if="company.website" :href="company.website" target="_blank" rel="noopener" class="link text-xs opacity-60 shrink-0" title="Abrir sitio">↗</a>
                  </dd>
                </div>
                <div>
                  <dt class="fact-action">
                    Correos
                    <button type="button" class="btn btn-xs btn-ghost btn-square" title="Agregar correo" aria-label="Agregar correo" @click="emailsField?.add()">+</button>
                  </dt>
                  <dd><ContactValuesField ref="emailsField" kind="email" :typed="false" :show-add="false" :values="company.emails" :save="(emails) => saveFields({ emails })" /></dd>
                </div>
                <div>
                  <dt class="fact-action">
                    Teléfonos
                    <button type="button" class="btn btn-xs btn-ghost btn-square" title="Agregar teléfono" aria-label="Agregar teléfono" @click="phonesField?.add()">+</button>
                  </dt>
                  <dd><ContactValuesField ref="phonesField" kind="phone" :typed="false" :show-add="false" :values="company.phones" :save="(phones) => saveFields({ phones })" /></dd>
                </div>
                <div>
                  <dt>Dirección</dt>
                  <dd><InlineField :value="company.address" placeholder="Agregar dirección" :save="(v) => saveField('address', v)" /></dd>
                </div>
                <div>
                  <dt>Creada</dt>
                  <dd>{{ formatDateTime(company.createdAt) }}</dd>
                </div>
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
                      <span class="block text-xs opacity-60 truncate">{{ deal.contact?.name ?? 'Sin contacto' }}</span>
                    </span>
                    <span class="badge badge-sm" :class="stageBadgeClass(deal.stage.outcome)">{{ deal.stage.name }}</span>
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
        :target="{ type: 'company', id: company.id, name: company.name }"
        @close="linkOpen = false"
        @linked="refresh()"
      />
    </template>
  </div>
</template>

<style scoped>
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
