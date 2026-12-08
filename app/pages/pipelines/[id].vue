<script setup lang="ts">
/**
 * Configuración de un pipeline: nombre y etapas (nombre, orden, agregar y eliminar).
 * Las etapas abiertas se reordenan arrastrándolas. Ganado y Perdido son etapas de
 * cierre: se pueden renombrar, pero siempre van al final y no se eliminan (los
 * botones del deal mueven a ellas).
 */

// #############
// Imports
// #############
import { VueDraggable } from 'vue-draggable-plus'

// #############
// Composables
// #############
const route = useRoute()
const toast = useToast()
const { confirm } = useConfirm()
const pipelinesApi = usePipelines()

// #############
// Constantes
// #############
const OUTCOME_LABEL = { won: 'Cierre · ganado', lost: 'Cierre · perdido' } as const

// #############
// Estado reactivo
// #############
const busy = ref(false)
// Copia editable de las etapas abiertas: VueDraggable la reordena en el lugar
const openStages = ref<PipelineStage[]>([])

// #############
// Carga de datos
// #############
const { data: pipeline, error, refresh } = await usePipeline(() => String(route.params.id))

useHead({ title: () => (pipeline.value ? `Configurar ${pipeline.value.name}` : 'Pipeline') })

// #############
// Computed
// #############
const boardLink = computed(() => `/deals?pipeline=${pipeline.value?.id ?? ''}`)
const crumbs = computed(() => [{ label: pipeline.value?.name ?? 'Pipeline', to: boardLink.value }, { label: 'Configuración' }])
const closingStages = computed(() => pipeline.value?.stages.filter((s) => s.outcome) ?? [])
// Con openStages (el orden arrastrado) para que el degradado se actualice al reordenar
const colors = computed(() => stageColors([...openStages.value, ...closingStages.value]))
const dealTotal = computed(() => pipeline.value?.stages.reduce((n, s) => n + s.dealCount, 0) ?? 0)

// #############
// Watchers
// #############
// Cada recarga del pipeline (o revertir un orden fallido) rehace la copia arrastrable
watch(() => pipeline.value?.stages, (stages) => {
  openStages.value = (stages ?? []).filter((s) => !s.outcome)
}, { immediate: true })

// #############
// Funciones
// #############
/** Ejecuta una acción, recarga la vista y avisa; con `rethrow` el error vuelve al InlineField para que siga abierto. */
const run = async (action: () => Promise<unknown>, ok: string, fail: string, rethrow = false) => {
  if (busy.value) return
  busy.value = true
  try {
    await action()
    await refresh()
    toast.success(ok)
  } catch (e) {
    toast.error(getErrorMessage(e, fail))
    if (rethrow) throw e
  } finally {
    busy.value = false
  }
}

/** Motivo por el que una etapa no se puede eliminar (null si se puede). */
const lockReason = (stage: PipelineStage) => {
  if (stage.outcome) return 'Las etapas de cierre no se eliminan'
  if (stage.dealCount > 0) return `Tiene ${stage.dealCount} deal(s): muévelos antes`
  if (openStages.value.length === 1) return 'El pipeline necesita al menos una etapa abierta'
  return null
}

// #############
// Event handlers
// #############
const saveName = (name: string | null) => {
  if (!pipeline.value || !name) return Promise.resolve()
  const id = pipeline.value.id
  return run(async () => {
    await pipelinesApi.update(id, { name })
    await refreshPipelineList()
  }, 'Pipeline renombrado', 'No se pudo renombrar', true)
}

const saveStageProbability = (stage: PipelineStage, value: string | null) => {
  if (value === null || value === '') return Promise.resolve()
  return run(() => pipelinesApi.updateStage(stage.id, { probability: Number(value) }), 'Probabilidad actualizada', 'No se pudo guardar', true)
}

const saveStageName = (stage: PipelineStage, name: string | null) => {
  if (!name) return Promise.resolve()
  return run(() => pipelinesApi.updateStage(stage.id, { name }), 'Etapa actualizada', 'No se pudo guardar', true)
}

// Al soltar: guarda el nuevo orden; si falla, la recarga del pipeline vuelve al orden real
const handleReorder = () => {
  if (!pipeline.value) return
  const id = pipeline.value.id
  const ids = openStages.value.map((s) => s.id)
  run(() => pipelinesApi.reorderStages(id, ids), 'Orden actualizado', 'No se pudo reordenar').then(() => {
    // run() no recarga si falla: se restaura el orden guardado
    openStages.value = (pipeline.value?.stages ?? []).filter((s) => !s.outcome)
  })
}

const addStage = () => {
  if (!pipeline.value) return
  const id = pipeline.value.id
  run(() => pipelinesApi.addStage(id, { name: 'Nueva etapa' }), 'Etapa agregada: renómbrala con un clic', 'No se pudo agregar la etapa')
}

const removeStage = async (stage: PipelineStage) => {
  const ok = await confirm({
    title: `¿Eliminar la etapa "${stage.name}"?`,
    message: 'No tiene deals, así que no se pierde información.',
    confirmLabel: 'Eliminar',
    danger: true,
  })
  if (ok) run(() => pipelinesApi.removeStage(stage.id), `Etapa "${stage.name}" eliminada`, 'No se pudo eliminar la etapa')
}

const removePipeline = async () => {
  if (!pipeline.value) return
  const { id, name } = pipeline.value
  const ok = await confirm({
    title: `¿Eliminar "${name}"?`,
    message: 'Se borran el pipeline y sus etapas. Solo es posible si no tiene deals. Esta acción no se puede deshacer.',
    confirmLabel: 'Eliminar',
    danger: true,
  })
  if (!ok) return
  try {
    await pipelinesApi.remove(id)
    await refreshPipelineList()
    toast.success(`Pipeline "${name}" eliminado`)
    await navigateTo('/deals')
  } catch (e) {
    toast.error(getErrorMessage(e, 'No se pudo eliminar el pipeline'))
  }
}
</script>

<template>
  <div>
    <AppBreadcrumbs v-if="error" :items="crumbs" />

    <div v-if="error" class="alert alert-error">
      {{ error.statusCode === 404 ? 'El pipeline no existe.' : 'No se pudo cargar el pipeline.' }}
    </div>

    <div v-else-if="pipeline" class="shell">
      <DetailHeader :crumbs="crumbs">
        <template #title>
          <InlineField :value="pipeline.name" required input-class="input-lg text-2xl font-bold" :save="saveName" />
        </template>
        <template #figures>
          <DetailFigures>
            <div>
              <dt>Etapas</dt>
              <dd>{{ pipeline.stages.length }}</dd>
            </div>
            <div>
              <dt>Deals</dt>
              <dd>{{ dealTotal }}</dd>
            </div>
          </DetailFigures>
        </template>
        <template #meta>
          <IconSettings />
          <span>Configuración del pipeline</span>
        </template>
        <template #actions>
          <NuxtLink :to="boardLink" class="btn btn-sm btn-ghost">Ver el tablero</NuxtLink>
          <button class="btn btn-sm btn-ghost text-error" @click="removePipeline">Eliminar</button>
        </template>
      </DetailHeader>

      <section class="card bg-base-100 shadow-sm">
        <div class="card-body">
          <h2 class="font-semibold flex items-center gap-1">
            Etapas <span class="opacity-50 font-normal">({{ pipeline.stages.length }})</span>
            <button type="button" class="btn btn-xs btn-ghost btn-square ml-auto" title="Agregar etapa" aria-label="Agregar etapa" :disabled="busy" @click="addStage">+</button>
          </h2>
          <p class="muted mb-2">
            En el orden del tablero: arrastra las etapas abiertas desde ⠿ para reordenarlas. Las de cierre (Ganado y Perdido) van siempre al final y no se eliminan.
          </p>

          <!-- Abiertas: se arrastran desde el asa ⠿ -->
          <VueDraggable
            v-model="openStages"
            tag="ol"
            class="stages"
            handle=".handle"
            :animation="150"
            :disabled="busy"
            ghost-class="ghost"
            @update="handleReorder"
          >
            <li v-for="stage in openStages" :key="stage.id" class="stage">
              <span class="handle" title="Arrastra para reordenar" aria-hidden="true">⠿</span>
              <span class="dot" :style="{ background: colors[stage.id] }" aria-hidden="true" />
              <div class="name">
                <InlineField :value="stage.name" required :save="(v) => saveStageName(stage, v)" />
              </div>
              <div class="probability" title="Probabilidad de cierre">
                <InlineField
                  :value="String(stage.probability)"
                  type="number"
                  required
                  :min="0"
                  :max="100"
                  input-class="w-20"
                  :save="(v) => saveStageProbability(stage, v)"
                >
                  {{ stage.probability }}%
                </InlineField>
              </div>
              <span class="count">{{ stage.dealCount }} {{ stage.dealCount === 1 ? 'deal' : 'deals' }}</span>
              <span class="tip" :title="lockReason(stage) ?? 'Eliminar etapa'">
                <button
                  type="button"
                  class="btn btn-xs btn-ghost btn-square text-error"
                  :disabled="busy || !!lockReason(stage)"
                  :aria-label="`Eliminar ${stage.name}`"
                  @click="removeStage(stage)"
                >
                  <IconTrash class="icon" />
                </button>
              </span>
            </li>
          </VueDraggable>

          <!-- Cierre: fijas al final, con su color (verde/rojo) -->
          <ol class="stages closing">
            <li v-for="stage in closingStages" :key="stage.id" class="stage">
              <span class="dot" :style="{ background: colors[stage.id] }" aria-hidden="true" />
              <div class="name">
                <InlineField :value="stage.name" required :save="(v) => saveStageName(stage, v)" />
              </div>
              <span class="probability is-fixed" title="Probabilidad fija">{{ stage.probability }}%</span>
              <span class="badge badge-soft badge-sm" :class="stageBadgeClass(stage.outcome)">{{ stage.outcome ? OUTCOME_LABEL[stage.outcome] : '' }}</span>
              <span class="count">{{ stage.dealCount }} {{ stage.dealCount === 1 ? 'deal' : 'deals' }}</span>
            </li>
          </ol>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.shell {
  display: flex;
  flex-direction: column;
  gap: 0.875rem;
  max-width: 56rem;
}

.muted {
  font-size: 0.8125rem;
  opacity: 0.6;
}

.stages {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  list-style: none;
}

.stage {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 0.75rem;
  padding: 0.5rem 0.75rem;
  border-radius: var(--radius-field);
  background: var(--color-base-200);
}

.closing {
  margin-top: 0.75rem;
}

.handle {
  width: 1rem;
  cursor: grab;
  opacity: 0.45;
  text-align: center;
  user-select: none;
}

.stage:hover .handle {
  opacity: 1;
}

.ghost {
  opacity: 0.4;
}

/* Mismo ancho que el asa para alinear los nombres */
.dot {
  width: 0.625rem;
  height: 0.625rem;
  margin-inline: 0.1875rem;
  border-radius: 9999px;
}

.name {
  flex: 1 1 10rem;
  min-width: 0;
  font-weight: 500;
}

.probability {
  min-width: 3.5rem;
  font-size: 0.875rem;
  font-weight: 600;
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.probability.is-fixed {
  opacity: 0.6;
}

.count {
  font-size: 0.8125rem;
  opacity: 0.6;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

/* El title explica por qué el botón deshabilitado no se puede usar */
.tip {
  display: inline-flex;
}

.icon {
  font-size: 0.9375rem;
}
</style>
