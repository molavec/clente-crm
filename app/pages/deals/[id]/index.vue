<script setup lang="ts">
// #############
// Composables
// #############
const route = useRoute()
const toast = useToast()
const { confirm } = useConfirm()
const deals = useDeals()

// #############
// Constantes
// #############
const SOURCE_OPTIONS = toOptions(DEAL_SOURCES)

type DealField = 'title' | 'ownerId' | 'source' | 'expectedCloseDate'
type DealPatch = Partial<Record<DealField, string | null>> | { value: number } | { probability: number | null } | { tags: string[] }

// #############
// Estado reactivo
// #############
const tagsField = ref<{ add: () => void }>()
const contactsOpen = ref(false)
const contactBusy = ref(false)
const tab = ref<'activity' | 'notes'>('activity')
const moving = ref(false)

// #############
// Carga de datos
// #############
const { data: deal, error, refresh } = await useDeal(() => String(route.params.id))
// Solo las etapas del pipeline del deal (barra de etapas y botones Ganado/Perdido)
const { data: stages } = await useStages(() => deal.value?.pipeline.id)
const { data: users } = await useUsers()

useHead({ title: () => deal.value?.title ?? 'Deal' })

// #############
// Computed
// #############
const boardLink = computed(() => (deal.value ? `/deals?pipeline=${deal.value.pipeline.id}` : '/deals'))
const crumbs = computed(() => [{ label: deal.value?.pipeline.name ?? 'Deals', to: boardLink.value }, { label: deal.value?.title ?? '…' }])
const ownerOptions = computed(() => users.value.map((u) => ({ value: u.id, label: u.name })))

/** Para el drawer: un contacto nuevo toma la empresa del principal. */
const contactTarget = computed(() => deal.value && {
  type: 'deal' as const,
  id: deal.value.id,
  name: deal.value.title,
  companyId: deal.value.company?.id ?? null,
  linkedContactIds: deal.value.contacts.map((c) => c.id),
})

const companySize = computed(() => {
  const size = deal.value?.company?.size
  return size ? (COMPANY_SIZES as Record<string, string>)[size] ?? size : null
})

// Cierre estimado: días restantes + fecha corta
const close = computed(() => describeClose(deal.value?.expectedCloseDate ?? null))

// Botones Ganado/Perdido: mueven el deal a la etapa de cierre correspondiente
const wonStage = computed(() => stages.value.find((s) => s.outcome === 'won'))
const lostStage = computed(() => stages.value.find((s) => s.outcome === 'lost'))

// #############
// Funciones
// #############
// Guarda campos desde la edición en línea; relanza el error para que el campo siga abierto
const saveFields = async (body: DealPatch) => {
  if (!deal.value) return
  try {
    await deals.update(deal.value.id, body)
    await refresh()
    toast.success('Deal actualizado')
  } catch (e) {
    toast.error(getErrorMessage(e, 'No se pudo guardar'))
    throw e
  }
}

const saveField = (field: DealField, value: string | null) => saveFields({ [field]: value })
// Los campos numéricos llegan como texto desde InlineField
const saveValue = (v: string | null) => saveFields({ value: v ? Number(v) : 0 })
const saveProbability = (v: string | null) => saveFields({ probability: v ? Number(v) : null })

const contactAction = async (run: () => Promise<unknown>, ok: string, fail: string) => {
  if (contactBusy.value) return
  contactBusy.value = true
  try {
    await run()
    await refresh()
    toast.success(ok)
  } catch (e) {
    toast.error(getErrorMessage(e, fail))
  } finally {
    contactBusy.value = false
  }
}

// #############
// Event handlers
// #############
const makePrimary = (c: DealContact) => {
  if (!deal.value) return
  const dealId = deal.value.id
  contactAction(() => deals.setPrimaryContact(dealId, c.id), `${c.name} es ahora el contacto principal`, 'No se pudo cambiar el principal')
}

const removeContact = async (c: DealContact) => {
  if (!deal.value) return
  const ok = await confirm({
    title: `¿Quitar a ${c.name} del deal?`,
    message: c.isPrimary && deal.value.contacts.length > 1
      ? 'Es el contacto principal: el siguiente pasará a serlo. El contacto no se borra.'
      : 'El contacto no se borra; solo deja de participar en este deal.',
    confirmLabel: 'Quitar',
  })
  if (!ok) return
  const dealId = deal.value.id
  contactAction(() => deals.removeContact(dealId, c.id), `${c.name} quitado del deal`, 'No se pudo quitar el contacto')
}

const moveTo = async (stage: Stage) => {
  if (!deal.value || moving.value || stage.id === deal.value.stageId) return
  moving.value = true
  try {
    await deals.move(deal.value.id, stage.id)
    await refresh()
    toast.success(`Movido a ${stage.name}`)
  } catch (e) {
    toast.error(getErrorMessage(e, 'No se pudo mover el deal'))
  } finally {
    moving.value = false
  }
}

const remove = async () => {
  if (!deal.value) return
  const ok = await confirm({
    title: `¿Eliminar "${deal.value.title}"?`,
    message: 'Se borrarán también su historial y sus notas. Esta acción no se puede deshacer.',
    confirmLabel: 'Eliminar',
    danger: true,
  })
  if (!ok) return
  try {
    await deals.remove(deal.value.id)
    toast.success(`Deal "${deal.value.title}" eliminado`)
    await navigateTo(boardLink.value)
  } catch (e) {
    toast.error(getErrorMessage(e, 'No se pudo eliminar el deal'))
  }
}
</script>

<template>
  <div>
    <AppBreadcrumbs v-if="error" :items="crumbs" />

    <div v-if="error" class="alert alert-error">
      {{ error.statusCode === 404 ? 'El deal no existe.' : 'No se pudo cargar el deal.' }}
    </div>

    <div v-else-if="deal" class="shell">
      <!-- Encabezado: nombre + cifras, empresa + acciones, barra de etapas -->
      <DetailHeader :crumbs="crumbs">
        <template #title>
          <InlineField :value="deal.title" required input-class="input-lg text-2xl font-bold" :save="(v) => saveField('title', v)" />
        </template>
        <template #figures>
          <DetailFigures>
            <div>
              <dt>Probabilidad</dt>
              <dd>
                <!-- Vaciar el campo vuelve a heredar la probabilidad de la etapa -->
                <InlineField :value="deal.probabilityInherited ? null : String(deal.probability)" type="number" :min="0" :max="100" input-class="w-24" :save="saveProbability">
                  {{ deal.probability }}%
                  <span v-if="deal.probabilityInherited" class="text-xs opacity-50" title="Hereda la probabilidad de la etapa; cambia al moverlo">de la etapa</span>
                </InlineField>
              </dd>
            </div>
            <div>
              <dt>Cierre</dt>
              <dd>
                <InlineField :value="deal.expectedCloseDate" type="date" input-class="w-40" :save="(v) => saveField('expectedCloseDate', v)">
                  <template v-if="close">
                    <span class="block" :class="{ 'text-error': close.overdue }">{{ close.label }}</span>
                    <span class="sub">{{ close.date }}</span>
                  </template>
                  <span v-else class="opacity-40">—</span>
                </InlineField>
              </dd>
            </div>
            <div>
              <dt>Valor</dt>
              <dd :title="formatMoney(deal.value)">
                <InlineField :value="String(deal.value)" type="number" :min="0" required input-class="w-36" :save="saveValue">
                  {{ formatCompactMoney(deal.value) }}
                </InlineField>
              </dd>
            </div>
          </DetailFigures>
        </template>
        <template #meta>
          <template v-if="deal.company">
            <AppAvatar :name="deal.company.name" shape="square" size="xs" tone="neutral" />
            <NuxtLink :to="`/companies/${deal.company.id}`" class="link link-hover">{{ deal.company.name }}</NuxtLink>
            <span class="opacity-50">·</span>
          </template>
          <span class="badge badge-sm font-semibold" :style="stageBadgeStyle(stageColors(stages)[deal.stageId], deal.stage.outcome)">{{ deal.stage.name }}</span>
        </template>
        <template #actions>
          <NuxtLink :to="boardLink" class="btn btn-sm btn-ghost">Ver el tablero</NuxtLink>
          <button class="btn btn-sm btn-ghost text-error" @click="remove">Eliminar</button>
          <template v-if="lostStage">
            <span v-if="deal.stageId === lostStage.id" class="btn btn-sm btn-error btn-disabled no-animation" aria-disabled="true">✕ Perdido</span>
            <button v-else class="btn btn-sm btn-outline btn-error" :disabled="moving" @click="moveTo(lostStage)">Perdido</button>
          </template>
          <template v-if="wonStage">
            <span v-if="deal.stageId === wonStage.id" class="btn btn-sm btn-success btn-disabled no-animation" aria-disabled="true">✓ Ganado</span>
            <button v-else class="btn btn-sm btn-success" :disabled="moving" @click="moveTo(wonStage)">Ganado</button>
          </template>
        </template>

        <DealStageBar :stages="stages" :current-stage-id="deal.stageId" :disabled="moving" @select="moveTo" />
      </DetailHeader>

      <div class="layout">
        <!-- Lateral: detalles, contacto y empresa, cada uno en su card -->
        <div class="column">
          <section class="card bg-base-100 shadow-sm">
            <div class="card-body">
              <h2 class="font-semibold mb-2">Detalles</h2>
              <dl class="fact-list">
                <div>
                  <dt>Responsable</dt>
                  <dd>
                    <InlineSelect :value="deal.ownerId" :options="ownerOptions" empty-label="Sin responsable" placeholder="Asignar responsable" :save="(v) => saveField('ownerId', v)" />
                  </dd>
                </div>
                <div>
                  <dt>Origen</dt>
                  <dd>
                    <InlineSelect :value="deal.source" :options="SOURCE_OPTIONS" empty-label="Sin origen" placeholder="Agregar origen" :save="(v) => saveField('source', v)" />
                  </dd>
                </div>
                <div>
                  <dt class="fact-action">
                    Etiquetas
                    <button type="button" class="btn btn-xs btn-ghost btn-square" title="Agregar etiqueta" aria-label="Agregar etiqueta" @click="tagsField?.add()">+</button>
                  </dt>
                  <dd><InlineTags ref="tagsField" :values="deal.tags" :save="(tags) => saveFields({ tags })" /></dd>
                </div>
                <div>
                  <dt>Creado</dt>
                  <dd>{{ formatDateTime(deal.createdAt) }}</dd>
                </div>
                <div>
                  <dt>Actualizado</dt>
                  <dd>{{ formatDateTime(deal.updatedAt) }}</dd>
                </div>
              </dl>
            </div>
          </section>

          <section class="card bg-base-100 shadow-sm">
            <div class="card-body">
              <h2 class="font-semibold mb-2 flex items-center gap-1">
                Contactos <span class="opacity-50 font-normal">({{ deal.contacts.length }})</span>
                <button type="button" class="btn btn-xs btn-ghost btn-square ml-auto" title="Agregar contacto" aria-label="Agregar contacto" @click="contactsOpen = true">+</button>
              </h2>
              <p v-if="deal.contacts.length === 0" class="muted">
                Sin contactos.
                <button class="link" @click="contactsOpen = true">Agregar uno</button>
              </p>
              <!-- Una fila por contacto; estrella = principal. Marcar principal y quitar aparecen al pasar el cursor -->
              <ul v-else class="people">
                <DealContactItem v-for="c in deal.contacts" :key="c.id" :contact="c" :show-star="deal.contacts.length > 1">
                  <template #actions>
                    <button
                      v-if="!c.isPrimary"
                      type="button"
                      class="btn btn-xs btn-ghost btn-square"
                      title="Marcar como principal"
                      :aria-label="`Marcar a ${c.name} como principal`"
                      :disabled="contactBusy"
                      @click="makePrimary(c)"
                    >
                      <IconStar class="icon" />
                    </button>
                    <button
                      type="button"
                      class="btn btn-xs btn-ghost btn-square text-error"
                      title="Quitar del deal"
                      :aria-label="`Quitar a ${c.name} del deal`"
                      :disabled="contactBusy"
                      @click="removeContact(c)"
                    >
                      <IconTrash class="icon" />
                    </button>
                  </template>
                </DealContactItem>
              </ul>
            </div>
          </section>

          <section class="card bg-base-100 shadow-sm">
            <div class="card-body">
              <div class="flex items-center justify-between gap-2 mb-2">
                <h2 class="font-semibold">Empresa</h2>
                <NuxtLink v-if="deal.company" :to="`/companies/${deal.company.id}`" class="btn btn-xs btn-ghost">Ver ficha ↗</NuxtLink>
              </div>
              <template v-if="deal.company">
                <div class="flex items-center gap-3">
                  <AppAvatar :name="deal.company.name" shape="square" tone="neutral" />
                  <span class="font-semibold min-w-0">{{ deal.company.name }}</span>
                </div>
                <dl class="fact-list mt-4">
                  <div>
                    <dt>Industria</dt>
                    <dd>{{ deal.company.industry ?? '—' }}</dd>
                  </div>
                  <div>
                    <dt>Personas</dt>
                    <dd>{{ companySize ?? '—' }}</dd>
                  </div>
                  <div>
                    <dt>Sitio web</dt>
                    <dd>
                      <a v-if="deal.company.website" :href="deal.company.website" target="_blank" rel="noopener" class="link link-hover">{{ deal.company.website }}</a>
                      <span v-else>—</span>
                    </dd>
                  </div>
                </dl>
              </template>
              <p v-else class="muted">{{ deal.contact ? 'El contacto principal no tiene empresa.' : 'Se toma del contacto principal del deal.' }}</p>
            </div>
          </section>
        </div>

        <!-- Principal: actividad y notas -->
        <section class="card bg-base-100">
          <div class="card-body">
            <div role="tablist" class="tabs tabs-box tabs-sm self-start">
              <button role="tab" class="tab" :class="{ 'tab-active': tab === 'activity' }" @click="tab = 'activity'">Actividad</button>
              <button role="tab" class="tab" :class="{ 'tab-active': tab === 'notes' }" @click="tab = 'notes'">Notas</button>
            </div>
            <div class="mt-4">
              <DealActivity v-if="tab === 'activity'" :key="deal.updatedAt" :deal-id="deal.id" />
              <NotesPanel v-else :url="`/api/deals/${deal.id}/notes`" />
            </div>
          </div>
        </section>
      </div>

      <ContactLinkDrawer
        v-if="contactTarget"
        :open="contactsOpen"
        :target="contactTarget"
        @close="contactsOpen = false"
        @linked="refresh()"
      />
    </div>
  </div>
</template>

<style scoped>
.shell {
  display: flex;
  flex-direction: column;
  gap: 0.875rem;
}

.muted {
  font-size: 0.8125rem;
  opacity: 0.6;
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
}

.column {
  display: flex;
  flex-direction: column;
  gap: 0.875rem;
  min-width: 0;
}

.people {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.icon {
  font-size: 0.9375rem;
}
</style>
