<script setup lang="ts">
// #############
// Imports
// #############
import { VueDraggable, type SortableEvent } from 'vue-draggable-plus'

// #############
// Constantes
// #############
const POSITION_GAP = 1000
const ONE_YEAR = 60 * 60 * 24 * 365

// #############
// Props & emits
// #############
const props = defineProps<{ stages: BoardStage[] }>()

const emit = defineEmits<{
  move: [payload: { deal: BoardDeal, stageId: string, position: number }]
  open: [dealId: string]
}>()

// #############
// Estado reactivo
// #############
const scrollRef = ref<{ viewport: HTMLElement | undefined }>()
// El elemento que desplaza es el viewport de AppScrollArea
const boardRef = computed(() => scrollRef.value?.viewport)
/** Etapas vacías al cargar el tablero (no al vaciarse arrastrando: la columna no debe cerrarse en medio del arrastre). */
const emptyAtLoad = ref(new Set<string>())
/** Recibe el deal que se suelta sobre una franja contraída; se vacía al instante. */
const stripDrop = ref<BoardDeal[]>([])

// #############
// Composables
// #############
// Va después del estado porque necesita boardRef.
// Espacio + arrastrar desplaza el tablero; mientras Espacio está presionado se
// desactiva el drag & drop de tarjetas para que el arrastre desplace
const { spaceHeld, panning, overflowing } = useDragScroll(boardRef)
const { data: users } = useUsers()
/** Etapas abiertas o contraídas a mano (true = contraída); las demás siguen la regla por defecto. */
const collapsedPrefs = useCookie<Record<string, boolean>>('board-collapsed', { default: () => ({}), maxAge: ONE_YEAR })

// #############
// Computed
// #############
const colors = computed(() => stageColors(props.stages))

/** Iniciales del responsable de cada deal, por id de usuario. */
const initials = computed(() => new Map(users.value.map((u) => [u.id, userInitials(u.name)])))

/** Monto de cada etapa y su proporción respecto de la etapa con más monto (barra del carril). */
const totals = computed(() => {
  const sums = new Map(props.stages.map((stage) => [stage.id, stage.deals.reduce((sum, deal) => sum + deal.value, 0)]))
  const max = Math.max(1, ...sums.values())
  return new Map([...sums].map(([id, total]) => [id, { total, share: total / max }]))
})

// #############
// Watchers
// #############
// Solo cuando llega un tablero nuevo (carga, cambio de pipeline o de filtros), no al mover tarjetas
watch(() => props.stages, (stages) => {
  emptyAtLoad.value = new Set(stages.filter((stage) => !stage.deals.length).map((stage) => stage.id))
}, { immediate: true })

// #############
// Funciones
// #############
/** Contraídas por defecto: las de cierre (Ganado, Perdido) y las vacías. */
const isCollapsed = (stage: BoardStage) => collapsedPrefs.value[stage.id] ?? (stage.outcome !== null || emptyAtLoad.value.has(stage.id))

/** Color del carril: verde de claro a oscuro según avanza la etapa; Ganado verde y Perdido rojo. */
const stageAccent = (stage: BoardStage) => ({ '--stage': colors.value[stage.id] })

const userInitials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('')

/** Indexación fraccionaria: la posición nueva queda entre las vecinas. */
const positionBetween = (prev?: number, next?: number) => {
  if (prev !== undefined && next !== undefined) return (prev + next) / 2
  if (prev !== undefined) return prev + POSITION_GAP
  if (next !== undefined) return next / 2
  return POSITION_GAP
}

// #############
// Event handlers
// #############
/**
 * Se llama en @add (llega de otra columna) y @update (reordenada en la misma).
 * vue-draggable-plus ya actualizó el v-model antes de este handler,
 * así que stage.deals refleja el orden nuevo.
 */
const handleDrop = (evt: SortableEvent, stage: BoardStage) => {
  const index = evt.newDraggableIndex ?? evt.newIndex
  if (index === undefined) return
  const deal = stage.deals[index]
  if (!deal) return

  const position = positionBetween(stage.deals[index - 1]?.position, stage.deals[index + 1]?.position)

  // Actualización optimista; el padre persiste y revierte si falla
  deal.position = position
  // Al cambiar de etapa el servidor le pone la probabilidad de la etapa (un reordenamiento no la toca)
  if (deal.stageId !== stage.id) deal.probability = stage.probability
  deal.stageId = stage.id
  emit('move', { deal, stageId: stage.id, position })
}

/** Soltar sobre una franja contraída deja el deal al final de esa etapa. */
const handleStripDrop = (stage: BoardStage) => {
  const deal = stripDrop.value[0]
  stripDrop.value = []
  if (!deal) return

  const position = positionBetween(stage.deals.at(-1)?.position, undefined)
  deal.position = position
  // Al cambiar de etapa el servidor le pone la probabilidad de la etapa (un reordenamiento no la toca)
  if (deal.stageId !== stage.id) deal.probability = stage.probability
  deal.stageId = stage.id
  stage.deals.push(deal)
  emit('move', { deal, stageId: stage.id, position })
}

const handleToggle = (stage: BoardStage) => {
  collapsedPrefs.value = { ...collapsedPrefs.value, [stage.id]: !isCollapsed(stage) }
}
</script>

<template>
  <!-- A todo el ancho del contenido; scroll horizontal con la línea arriba y vertical por carril -->
  <AppScrollArea
    ref="scrollRef"
    axis="x"
    bar="start"
    class="kanban"
    :viewport-class="['board', { 'is-pan-ready': spaceHeld, 'is-panning': panning }]"
  >
    <template v-for="stage in stages" :key="stage.id">
      <!-- Contraída: franja con el nombre en vertical; se le pueden soltar deals -->
      <VueDraggable
        v-if="isCollapsed(stage)"
        v-model="stripDrop"
        tag="section"
        group="deals"
        draggable=".strip-item"
        :disabled="spaceHeld"
        ghost-class="ghost"
        class="strip"
        :class="{ 'is-lost': stage.outcome === 'lost' }"
        :style="stageAccent(stage)"
        @add="handleStripDrop(stage)"
      >
        <button type="button" class="strip-toggle" :title="`Abrir ${stage.name}`" @click="handleToggle(stage)">
          <span class="strip-count">{{ stage.deals.length }}</span>
          <span class="strip-name">{{ stage.name }}</span>
          <span class="strip-total">{{ formatMoney(totals.get(stage.id)?.total ?? 0) }}</span>
        </button>
      </VueDraggable>

      <section v-else class="lane" :style="stageAccent(stage)">
        <header class="lane-head">
          <div class="lane-title">
            <button type="button" class="lane-toggle" :title="`Contraer ${stage.name}`" @click="handleToggle(stage)">
              <span class="dot" />
              <h2>{{ stage.name }}</h2>
            </button>
            <span class="lane-count" :title="`${stage.deals.length} ${stage.deals.length === 1 ? 'deal' : 'deals'}`">{{ stage.deals.length }}</span>
            <span class="lane-probability" title="Probabilidad de cierre">{{ stage.probability }}%</span>
          </div>
          <div class="lane-share">
            <span class="share-bar"><span :style="{ width: `${(totals.get(stage.id)?.share ?? 0) * 100}%` }" /></span>
            <span class="lane-total">{{ formatMoney(totals.get(stage.id)?.total ?? 0) }}</span>
          </div>
        </header>

        <AppScrollArea class="lane-scroll" viewport-class="lane-viewport">
          <VueDraggable
            v-model="stage.deals"
            group="deals"
            :animation="150"
            :disabled="spaceHeld"
            ghost-class="ghost"
            class="dropzone"
            @add="(evt: SortableEvent) => handleDrop(evt, stage)"
            @update="(evt: SortableEvent) => handleDrop(evt, stage)"
          >
            <DealCard
              v-for="deal in stage.deals"
              :key="deal.id"
              :deal="deal"
              :owner="deal.ownerId ? initials.get(deal.ownerId) : undefined"
              @click="emit('open', deal.id)"
              @keydown.enter="emit('open', deal.id)"
            />
          </VueDraggable>
          <p v-if="!stage.deals.length" class="empty">Arrastra un deal aquí</p>
        </AppScrollArea>
      </section>
    </template>
  </AppScrollArea>
  <p class="pan-hint" :class="{ 'is-visible': overflowing }">
    Mantén <kbd class="kbd kbd-xs">Espacio</kbd> y arrastra para desplazarte
  </p>
</template>

<style scoped>
/* Sangra hasta los bordes del contenido: anula el padding de la página (1.5rem del layout) */
.kanban {
  margin-inline: -1.5rem;
}

/* El viewport de AppScrollArea es el tablero: arriba deja aire para la línea de scroll */
.kanban :deep(.board) {
  display: flex;
  gap: 0.5rem;
  padding: 0.75rem 1.5rem 0;
}

/* Carriles de ancho fijo: las tarjetas no se comprimen; si no caben, scroll horizontal */
.lane {
  display: flex;
  flex: 0 0 17.5rem;
  flex-direction: column;
  max-height: calc(100dvh - 13.5rem);
  border-radius: var(--radius-box);
  background: color-mix(in oklab, var(--color-base-300) 45%, transparent);
}

.lane-head {
  padding: 0.75rem 0.875rem 0.5rem;
}

.lane-title {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.dot {
  width: 0.625rem;
  height: 0.625rem;
  flex-shrink: 0;
  border-radius: 9999px;
  background: var(--stage);
}

.lane-toggle {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 0.5rem;
  min-width: 0; /* necesario para que el truncado funcione dentro de flex */
  text-align: left;
  cursor: pointer;
}

.lane-toggle:hover h2 {
  opacity: 0.7;
}

.lane-title h2 {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.875rem;
  font-weight: 650;
}

.lane-count {
  min-width: 1.5rem;
  padding: 0 0.375rem;
  border-radius: 9999px;
  background: var(--color-base-100);
  font-size: 0.75rem;
  text-align: center;
}

.lane-share {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-top: 0.5rem;
}

.share-bar {
  flex: 1;
  height: 0.25rem;
  overflow: hidden;
  border-radius: 9999px;
  background: var(--color-base-100);
}

.share-bar span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--stage);
  transition: width 300ms ease;
}

.lane-probability {
  margin-left: auto;
  font-size: 0.75rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: color-mix(in oklab, var(--color-base-content) 55%, transparent);
}

.lane-total {
  font-size: 0.75rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.lane-scroll {
  flex: 1;
}

/* La línea vertical cae en el padding del carril, no sobre las tarjetas */
.lane-scroll :deep(.lane-viewport) {
  position: relative;
  padding: 0.25rem 0.625rem 0.75rem;
}

.dropzone {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  min-height: 5rem;
}

/* Sin deals: el aviso se superpone a la zona de soltar, que sigue recibiendo el arrastre */
.empty {
  position: absolute;
  inset: 0.25rem 0.625rem auto;
  height: 5rem;
  display: grid;
  place-items: center;
  border: 1px dashed var(--color-base-300);
  border-radius: var(--radius-field);
  font-size: 0.75rem;
  opacity: 0.5;
  pointer-events: none;
}

/* Franja contraída: angosta, con cantidad, nombre y monto */
.strip {
  display: flex;
  flex: 0 0 2.75rem;
  max-height: calc(100dvh - 13.5rem);
  overflow: hidden;
  border-radius: var(--radius-box);
  background: color-mix(in oklab, var(--color-base-300) 45%, transparent);
  transition: background 150ms ease, box-shadow 150ms ease;
}

/* Un deal arrastrado encima: la franja se marca (el fantasma no se dibuja, no cabe) */
.strip:has(.ghost) {
  background: color-mix(in oklab, var(--stage) 25%, transparent);
  box-shadow: inset 0 0 0 2px var(--stage);
}

.strip :deep(.ghost) {
  display: none;
}

.strip-toggle {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem 0;
  border-radius: inherit;
  cursor: pointer;
  transition: background 150ms ease;
}

.strip-toggle:hover {
  background: color-mix(in oklab, var(--color-base-300) 60%, transparent);
}

.strip-count {
  display: grid;
  place-items: center;
  min-width: 1.5rem;
  height: 1.5rem;
  padding: 0 0.25rem;
  border-radius: 9999px;
  background: var(--stage);
  color: var(--color-success-content);
  font-size: 0.6875rem;
  font-weight: 700;
}

/* Sobre el rojo de Perdido va su texto claro */
.is-lost .strip-count {
  color: var(--color-error-content);
}

.strip-name {
  writing-mode: vertical-rl;
  font-size: 0.8125rem;
  font-weight: 650;
  white-space: nowrap;
}

.strip-total {
  writing-mode: vertical-rl;
  font-size: 0.6875rem;
  font-variant-numeric: tabular-nums;
  opacity: 0.55;
}

/* Modo paneo: cursor de mano en todo el tablero, incluidas las tarjetas */
.kanban :deep(.is-pan-ready),
.kanban :deep(.is-pan-ready *) {
  cursor: grab !important;
}

.kanban :deep(.is-panning),
.kanban :deep(.is-panning *) {
  cursor: grabbing !important;
  user-select: none;
}

/* Ocupa siempre su línea: aparecer o desaparecer no mueve nada */
.pan-hint {
  margin-top: 0.5rem;
  font-size: 0.75rem;
  text-align: right;
  opacity: 0;
  transition: opacity 400ms ease;
}

.pan-hint.is-visible {
  opacity: 0.55;
}

/* ghost-class se aplica a un elemento de DealCard: :deep para alcanzarlo desde scoped */
.dropzone :deep(.ghost) {
  opacity: 0.4;
}
</style>
