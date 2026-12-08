<script setup lang="ts">
/**
 * Panel lateral del tablero: versión compacta de la ficha del deal
 * (encabezado con cifras y etapas, detalles, contactos, empresa, actividad y notas).
 * Mover de etapa desde aquí emite `changed` para que el tablero se recargue.
 */

// #############
// Composables
// #############
const toast = useToast()
const deals = useDeals()

// #############
// Props & emits
// #############
const props = defineProps<{
  dealId: string | null
  /** Etapas del pipeline abierto en el tablero (las del deal). */
  stages: Stage[]
}>()
const emit = defineEmits<{ close: [], changed: [] }>()

// #############
// Estado reactivo
// #############
const tab = ref<'activity' | 'notes'>('activity')
const moving = ref(false)
// "Abrir deal": id de la ficha a abrir cuando el panel termine de salir
const pendingOpen = ref<string | null>(null)

// #############
// Carga de datos
// #############
const { data: deal, error, execute, refresh } = useDeal(() => props.dealId, { immediate: false, watch: false })

// #############
// Computed
// #############
const ready = computed(() => deal.value && deal.value.id === props.dealId)
const close = computed(() => describeClose(deal.value?.expectedCloseDate ?? null))
const wonStage = computed(() => props.stages.find((s) => s.outcome === 'won'))
const lostStage = computed(() => props.stages.find((s) => s.outcome === 'lost'))
const sourceLabel = computed(() => {
  const source = deal.value?.source
  return source ? (DEAL_SOURCES as Record<string, string>)[source] ?? source : null
})
const companySize = computed(() => {
  const size = deal.value?.company?.size
  return size ? (COMPANY_SIZES as Record<string, string>)[size] ?? size : null
})

// #############
// Watchers
// #############
// Carga el deal cada vez que se abre el panel con otro id
watch(() => props.dealId, (id) => {
  if (id) execute()
}, { immediate: true })

// #############
// Event handlers
// #############
const moveTo = async (stage: Stage) => {
  if (!deal.value || moving.value || stage.id === deal.value.stageId) return
  moving.value = true
  try {
    await deals.move(deal.value.id, stage.id)
    await refresh()
    emit('changed')
    toast.success(`Movido a ${stage.name}`)
  } catch (e) {
    toast.error(getErrorMessage(e, 'No se pudo mover el deal'))
  } finally {
    moving.value = false
  }
}

// "Abrir deal": primero se cierra el panel y, cuando terminó de salir, se navega a la ficha
const openFull = (id: string) => {
  pendingOpen.value = id
  emit('close')
}

const handleAfterLeave = () => {
  if (!pendingOpen.value) return
  const id = pendingOpen.value
  pendingOpen.value = null
  navigateTo(`/deals/${id}`)
}
</script>

<template>
  <AppDrawer :open="!!dealId" label="Detalle del deal" width="34rem" @close="emit('close')" @after-leave="handleAfterLeave">
    <div class="body">
      <div v-if="error" class="alert alert-error text-sm">No se pudo cargar el deal.</div>

      <template v-else-if="ready && deal">
        <!-- Encabezado: como el de la ficha, en compacto -->
        <header class="box head">
          <div class="flex items-start justify-between gap-2">
            <p class="company">
              <template v-if="deal.company">
                <AppAvatar :name="deal.company.name" shape="square" size="xs" tone="neutral" />
                <NuxtLink :to="`/companies/${deal.company.id}`" class="link link-hover truncate">{{ deal.company.name }}</NuxtLink>
                <span class="opacity-50">·</span>
              </template>
              <span class="badge badge-sm font-semibold" :style="stageBadgeStyle(stageColors(stages)[deal.stageId], deal.stage.outcome)">{{ deal.stage.name }}</span>
            </p>
            <button class="btn btn-sm btn-ghost btn-square -mt-1 -mr-1" aria-label="Cerrar" @click="emit('close')">✕</button>
          </div>

          <h2 class="title">{{ deal.title }}</h2>

          <DetailFigures class="mt-4" compact>
            <div>
              <dt>Probabilidad</dt>
              <dd>
                <template v-if="deal.probability !== null">{{ deal.probability }}%</template>
                <span v-else class="opacity-40">—</span>
              </dd>
            </div>
            <div>
              <dt>Cierre</dt>
              <dd>
                <template v-if="close">
                  <span class="block" :class="{ 'text-error': close.overdue }">{{ close.label }}</span>
                  <span class="sub">{{ close.date }}</span>
                </template>
                <span v-else class="opacity-40">—</span>
              </dd>
            </div>
            <div>
              <dt>Valor</dt>
              <dd :title="formatMoney(deal.value)">{{ formatCompactMoney(deal.value) }}</dd>
            </div>
          </DetailFigures>

          <DealStageBar class="stage-bar" :stages="stages" :current-stage-id="deal.stageId" :disabled="moving" compact @select="moveTo" />

          <div class="actions">
            <a :href="`/deals/${deal.id}`" class="btn btn-sm btn-primary" @click.exact.prevent="openFull(deal.id)">Abrir deal</a>
            <span class="grow" />
            <template v-if="lostStage">
              <span v-if="deal.stageId === lostStage.id" class="btn btn-sm btn-error btn-disabled" aria-disabled="true">✕ Perdido</span>
              <button v-else class="btn btn-sm btn-outline btn-error" :disabled="moving" @click="moveTo(lostStage)">Perdido</button>
            </template>
            <template v-if="wonStage">
              <span v-if="deal.stageId === wonStage.id" class="btn btn-sm btn-success btn-disabled" aria-disabled="true">✓ Ganado</span>
              <button v-else class="btn btn-sm btn-success" :disabled="moving" @click="moveTo(wonStage)">Ganado</button>
            </template>
          </div>
        </header>

        <section class="box">
          <h3 class="box-title">Detalles</h3>
          <dl class="fact-list facts-2">
            <div>
              <dt>Responsable</dt>
              <dd>{{ deal.owner?.name ?? '—' }}</dd>
            </div>
            <div>
              <dt>Origen</dt>
              <dd>{{ sourceLabel ?? '—' }}</dd>
            </div>
            <div class="span-2">
              <dt>Etiquetas</dt>
              <dd class="flex flex-wrap gap-1.5">
                <span v-for="tag in deal.tags" :key="tag" class="badge badge-sm badge-ghost">{{ tag }}</span>
                <span v-if="deal.tags.length === 0">—</span>
              </dd>
            </div>
          </dl>
        </section>

        <section class="box">
          <h3 class="box-title">
            Contactos <span class="opacity-50 font-normal">({{ deal.contacts.length }})</span>
          </h3>
          <p v-if="deal.contacts.length === 0" class="muted">Sin contactos.</p>
          <ul v-else class="people">
            <DealContactItem v-for="c in deal.contacts" :key="c.id" :contact="c" :show-star="deal.contacts.length > 1" />
          </ul>
        </section>

        <section v-if="deal.company" class="box">
          <h3 class="box-title">Empresa</h3>
          <dl class="fact-list facts-2">
            <div class="span-2">
              <dt>Nombre</dt>
              <dd><NuxtLink :to="`/companies/${deal.company.id}`" class="link link-hover font-semibold">{{ deal.company.name }}</NuxtLink></dd>
            </div>
            <div>
              <dt>Industria</dt>
              <dd>{{ deal.company.industry ?? '—' }}</dd>
            </div>
            <div>
              <dt>Personas</dt>
              <dd>{{ companySize ?? '—' }}</dd>
            </div>
          </dl>
        </section>

        <section class="box">
          <div role="tablist" class="tabs tabs-box tabs-sm self-start">
            <button role="tab" class="tab" :class="{ 'tab-active': tab === 'activity' }" @click="tab = 'activity'">Actividad</button>
            <button role="tab" class="tab" :class="{ 'tab-active': tab === 'notes' }" @click="tab = 'notes'">Notas</button>
          </div>
          <div class="mt-3">
            <!-- :key fuerza recargar al cambiar de deal o de etapa -->
            <DealActivity v-if="tab === 'activity'" :key="`${deal.id}-${deal.updatedAt}`" :deal-id="deal.id" />
            <NotesPanel v-else :key="deal.id" :url="`/api/deals/${deal.id}/notes`" />
          </div>
        </section>
      </template>

      <!-- Cargando -->
      <div v-else class="box flex flex-col gap-3">
        <div class="flex justify-between">
          <div class="skeleton h-5 w-40" />
          <button class="btn btn-sm btn-ghost btn-square" aria-label="Cerrar" @click="emit('close')">✕</button>
        </div>
        <div class="skeleton h-8 w-3/4" />
        <div class="skeleton h-14 w-full" />
      </div>
    </div>
  </AppDrawer>
</template>

<style scoped>
.body {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  min-height: 100%;
  padding: 0.75rem;
  background: var(--color-base-200);
}

/* Bloques como las cards de la ficha */
.box {
  display: flex;
  flex-direction: column;
  padding: 1rem 1.125rem;
  border: 1px solid var(--color-base-300);
  border-radius: var(--radius-box);
  background: var(--color-base-100);
}

.box-title {
  margin-bottom: 0.625rem;
  font-weight: 600;
}

.muted {
  font-size: 0.8125rem;
  opacity: 0.6;
}

/* Encabezado */
.head {
  padding: 1.125rem 1.25rem 1.25rem;
}

.company {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  min-width: 0;
  font-size: 0.875rem;
  color: color-mix(in oklab, var(--color-base-content) 65%, transparent);
}

.title {
  margin-top: 0.5rem;
  font-size: clamp(1.375rem, 4vw, 1.75rem);
  font-weight: 650;
  line-height: 1.15;
  letter-spacing: -0.03em;
  overflow-wrap: anywhere;
}

.stage-bar {
  margin-top: 1rem;
  padding-top: 1rem;
  border-top: 1px solid var(--color-base-300);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  margin-top: 1rem;
}

/* Detalles y empresa en dos columnas cuando hay espacio */
.facts-2 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.875rem 1rem;
}

.facts-2 .span-2 {
  grid-column: 1 / -1;
}

.people {
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
}

/* Pantallas angostas: una columna */
@media (max-width: 28rem) {
  .facts-2 {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
