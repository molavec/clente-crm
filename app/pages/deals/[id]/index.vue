<script setup lang="ts">
const route = useRoute()
const id = computed(() => String(route.params.id))
const toast = useToast()
const { confirm } = useConfirm()

const { data: deal, error, refresh } = await useFetch<DealDetail>(() => `/api/deals/${id.value}`)
const { data: stages } = await useFetch<StageRef[]>('/api/stages', { default: () => [] })

useHead({ title: () => deal.value?.title ?? 'Deal' })

// Campos que aún no existen en el esquema: se muestran con datos estáticos
const placeholder = {
  probability: 70,
  closeDate: '20 ene 2027',
  daysLeft: 44,
  owner: 'Sofía Herrera',
  source: 'Evento',
  tags: ['Infraestructura', 'Q1'],
  companySize: '500–1000',
}

const currentStage = computed(() => stages.value.findIndex((s) => s.id === deal.value?.stageId))
const compactMoney = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', notation: 'compact', maximumFractionDigits: 1 })
const initials = (name: string) => name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()

const tab = ref<'activity' | 'notes'>('activity')
const moving = ref(false)

async function moveTo(stage: StageRef) {
  if (!deal.value || moving.value || stage.id === deal.value.stageId) return
  moving.value = true
  try {
    await $fetch('/api/deals/move', { method: 'PATCH', body: { dealId: deal.value.id, stageId: stage.id } })
    await refresh()
    toast.success(`Movido a ${stage.name}`)
  } catch (e) {
    toast.error(getErrorMessage(e, 'No se pudo mover el deal'))
  } finally {
    moving.value = false
  }
}

function notYet() {
  toast.info('Disponible pronto')
}

async function remove() {
  if (!deal.value) return
  const ok = await confirm({
    title: `¿Eliminar "${deal.value.title}"?`,
    message: 'Se borrarán también su historial y sus notas. Esta acción no se puede deshacer.',
    confirmLabel: 'Eliminar',
    danger: true,
  })
  if (!ok) return
  try {
    // 'as string': Nitro confunde /api/deals/${id} con /api/deals/move (solo PATCH)
    await $fetch(`/api/deals/${id.value}` as string, { method: 'DELETE' })
    toast.success(`Deal "${deal.value.title}" eliminado`)
    await navigateTo('/deals')
  } catch (e) {
    toast.error(getErrorMessage(e, 'No se pudo eliminar el deal'))
  }
}
</script>

<template>
  <div>
    <AppBreadcrumbs v-if="error" :items="[{ label: 'Pipeline principal', to: '/deals' }, { label: deal?.title ?? '…' }]" />

    <div v-if="error" class="alert alert-error">
      {{ error.statusCode === 404 ? 'El deal no existe.' : 'No se pudo cargar el deal.' }}
    </div>

    <div v-else-if="deal" class="shell">
      <!-- Encabezado: nombre + cifras, empresa + acciones, barra de etapas -->
      <header class="card bg-base-100">
        <div class="card-body head">
          <AppBreadcrumbs class="crumbs-in" :items="[{ label: 'Pipeline principal', to: '/deals' }, { label: deal?.title ?? '…' }]" />
          <div class="row">
            <h1>{{ deal.title }}</h1>
            <dl class="figures">
              <div>
                <dt>Probabilidad</dt>
                <dd>{{ placeholder.probability }}%</dd>
              </div>
              <div>
                <dt>Cierre</dt>
                <dd>{{ placeholder.daysLeft }} días</dd>
                <dd class="sub">{{ placeholder.closeDate }}</dd>
              </div>
              <div>
                <dt>Valor</dt>
                <dd class="value" :title="formatMoney(deal.value)">{{ compactMoney.format(deal.value) }}</dd>
              </div>
            </dl>
          </div>

          <div class="row row-2">
            <p class="company">
              <template v-if="deal.company">
                <span class="logo">{{ initials(deal.company.name) }}</span>
                <NuxtLink :to="`/companies/${deal.company.id}`" class="link link-hover">{{ deal.company.name }}</NuxtLink>
                <span class="opacity-50">·</span>
              </template>
              <span class="badge badge-soft badge-primary badge-sm font-semibold">{{ deal.stage.name }}</span>
            </p>
            <div class="flex flex-wrap gap-2">
              <NuxtLink :to="{ path: '/deals', query: { deal: deal.id } }" class="btn btn-sm btn-ghost">Ver en el tablero</NuxtLink>
              <NuxtLink :to="`/deals/${deal.id}/edit`" class="btn btn-sm">Editar</NuxtLink>
              <button class="btn btn-sm btn-ghost text-error" @click="remove">Eliminar</button>
              <button class="btn btn-sm btn-outline btn-error" @click="notYet">Perdido</button>
              <button class="btn btn-sm btn-success" @click="notYet">Ganado</button>
            </div>
          </div>

          <ol class="stepper" aria-label="Etapas del pipeline">
            <li v-for="(stage, i) in stages" :key="stage.id" :class="{ done: i < currentStage, current: i === currentStage }">
              <button :disabled="moving" :aria-current="i === currentStage ? 'step' : undefined" @click="moveTo(stage)">
                <span class="bar" />
                <span class="label">{{ stage.name }}</span>
              </button>
            </li>
          </ol>
        </div>
      </header>

      <div class="layout">
        <!-- Lateral: contacto, empresa y detalles -->
        <aside class="card bg-base-100 side">
          <div class="card-body">
            <section>
              <h2>Contacto</h2>
              <template v-if="deal.contact">
                <div class="flex items-center gap-3">
                  <div class="avatar avatar-placeholder">
                    <div class="bg-primary text-primary-content w-11 rounded-full">
                      <span class="text-sm font-semibold">{{ initials(deal.contact.name) }}</span>
                    </div>
                  </div>
                  <div>
                    <NuxtLink :to="`/contacts/${deal.contact.id}`" class="font-semibold link link-hover">{{ deal.contact.name }}</NuxtLink>
                    <p v-if="deal.contact.role" class="muted">{{ deal.contact.role }}</p>
                  </div>
                </div>
                <div class="flex gap-2 mt-4 mb-3">
                  <a v-if="deal.contact.email" :href="`mailto:${deal.contact.email}`" class="btn btn-xs btn-outline rounded-full">Email</a>
                  <a v-if="deal.contact.phone" :href="`tel:${deal.contact.phone}`" class="btn btn-xs btn-outline rounded-full">Llamar</a>
                </div>
                <p class="muted break-all leading-relaxed">
                  {{ deal.contact.email }}<br v-if="deal.contact.email && deal.contact.phone">{{ deal.contact.phone }}
                </p>
              </template>
              <p v-else class="muted">Sin contacto</p>
            </section>

            <section>
              <h2>Empresa</h2>
              <template v-if="deal.company">
                <NuxtLink :to="`/companies/${deal.company.id}`" class="font-semibold link link-hover">{{ deal.company.name }}</NuxtLink>
                <dl class="pairs">
                  <dt>Industria</dt><dd>{{ deal.company.industry ?? '—' }}</dd>
                  <dt>Sitio</dt><dd class="break-all">{{ deal.company.website ?? '—' }}</dd>
                  <dt>Personas</dt><dd>{{ placeholder.companySize }}</dd>
                </dl>
              </template>
              <p v-else class="muted">Sin empresa</p>
            </section>

            <section>
              <h2>Detalles</h2>
              <dl class="pairs">
                <dt>Responsable</dt><dd>{{ placeholder.owner }}</dd>
                <dt>Origen</dt><dd>{{ placeholder.source }}</dd>
                <dt>Creado</dt><dd>{{ formatDateTime(deal.createdAt) }}</dd>
                <dt>Actualizado</dt><dd>{{ formatDateTime(deal.updatedAt) }}</dd>
              </dl>
              <div class="flex flex-wrap gap-1.5 mt-4">
                <span v-for="tag in placeholder.tags" :key="tag" class="badge badge-sm badge-ghost">{{ tag }}</span>
              </div>
            </section>
          </div>
        </aside>

        <!-- Principal: actividad y notas -->
        <section class="card bg-base-100">
          <div class="card-body">
            <div role="tablist" class="tabs tabs-box tabs-sm self-start">
              <button role="tab" class="tab" :class="{ 'tab-active': tab === 'activity' }" @click="tab = 'activity'">Actividad</button>
              <button role="tab" class="tab" :class="{ 'tab-active': tab === 'notes' }" @click="tab = 'notes'">Notas</button>
            </div>
            <div class="mt-4">
              <ActivityTimeline v-if="tab === 'activity'" :key="deal.updatedAt" :deal-id="deal.id" />
              <NotesPanel v-else :url="`/api/deals/${deal.id}/notes`" />
            </div>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Migas dentro del encabezado: sin el aire que traen por defecto */
.head .crumbs-in {
  margin: -0.5rem 0 0.25rem;
  padding-block: 0;
}

.shell {
  display: flex;
  flex-direction: column;
  gap: 0.875rem;
}

.muted {
  font-size: 0.8125rem;
  opacity: 0.6;
}

/* Encabezado */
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

.company {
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

.figures .value {
  font-size: clamp(1.375rem, 3vw, 1.75rem);
  letter-spacing: -0.02em;
  line-height: 1.1;
}

.figures .sub {
  margin-top: 0.125rem;
  font-size: 0.75rem;
  font-weight: 400;
  opacity: 0.6;
}

/* Etapas segmentadas */
.stepper {
  display: grid;
  grid-auto-columns: minmax(0, 1fr);
  grid-auto-flow: column;
  gap: 0.375rem;
  margin-top: 1.25rem;
  padding-top: 1.5rem;
  border-top: 1px solid var(--color-base-300);
  list-style: none;
}

.stepper button {
  display: flex;
  flex-direction: column;
  gap: 0.625rem;
  width: 100%;
  text-align: left;
  cursor: pointer;
}

.stepper button:disabled {
  cursor: progress;
}

.bar {
  height: 0.3125rem;
  border-radius: 9999px;
  background: var(--color-base-300);
  transition: background 250ms ease, box-shadow 250ms ease;
}

.stepper button:hover .bar {
  background: color-mix(in oklab, var(--color-primary) 35%, var(--color-base-300));
}

.label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.8125rem;
  opacity: 0.6;
}

.stepper .done .bar {
  background: color-mix(in oklab, var(--color-primary) 55%, transparent);
}

.stepper .current .bar {
  background: var(--color-primary);
  box-shadow: 0 0 12px color-mix(in oklab, var(--color-primary) 60%, transparent);
}

.stepper .current .label {
  font-weight: 600;
  opacity: 1;
}

/* Cuerpo */
.layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 0.875rem;
  align-items: start;
}

@media (min-width: 960px) {
  .layout {
    grid-template-columns: 20rem minmax(0, 1fr);
  }

  .side {
    position: sticky;
    top: 1.5rem;
  }
}

.side section + section {
  margin-top: 1.25rem;
  padding-top: 1.25rem;
  border-top: 1px solid var(--color-base-300);
}

.side h2 {
  margin-bottom: 0.875rem;
  font-size: 0.75rem;
  font-weight: 500;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  opacity: 0.6;
}

.pairs {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 0.5rem 1rem;
  margin-top: 0.5rem;
  font-size: 0.875rem;
}

.pairs dt {
  opacity: 0.6;
}
</style>
