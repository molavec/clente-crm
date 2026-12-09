<script setup lang="ts">
/**
 * Área con scroll y barra superpuesta: se oculta la barra nativa y se dibuja una
 * línea fina en `primary` sobre el borde, en posición absoluta (no ocupa espacio
 * ni mueve el contenido). Aparece al desplazar o al acercar el mouse al borde y se
 * desvanece lento. La línea se puede arrastrar y un clic en el carril avanza una página.
 *
 * El contenido va en el slot; `viewportClass` da clases al elemento que desplaza
 * (estilarlo desde el padre con :deep). `viewport` queda expuesto (p. ej. useDragScroll).
 */

// #############
// Imports
// #############
import type { HTMLAttributes } from 'vue'

// #############
// Constantes
// #############
const MIN_THUMB = 32
/** Tiempo visible después de desplazar (ms). */
const HIDE_DELAY = 900

// #############
// Props & emits
// #############
const props = withDefaults(defineProps<{
  axis?: 'x' | 'y'
  /** Borde de la barra: 'start' = arriba (x) o izquierda (y); 'end' = abajo o derecha. */
  bar?: 'start' | 'end'
  /** Mismo formato que :class (texto, lista u objeto). */
  viewportClass?: HTMLAttributes['class']
}>(), { axis: 'y', bar: 'end', viewportClass: undefined })

// #############
// Estado reactivo
// #############
const viewport = ref<HTMLElement>()
const track = ref<HTMLElement>()
const size = ref(0)
const offset = ref(0)
const overflowing = ref(false)
const recentlyScrolled = ref(false)
const nearBar = ref(false)
const dragging = ref(false)

// #############
// Computed
// #############
const horizontal = computed(() => props.axis === 'x')
const visible = computed(() => overflowing.value && (recentlyScrolled.value || nearBar.value || dragging.value))

const thumbStyle = computed(() => (horizontal.value
  ? { width: `${size.value}px`, transform: `translateX(${offset.value}px)` }
  : { height: `${size.value}px`, transform: `translateY(${offset.value}px)` }))

// #############
// Ciclo de vida
// #############
let hideTimer: ReturnType<typeof setTimeout> | undefined
let resizeObserver: ResizeObserver | undefined
let mutationObserver: MutationObserver | undefined
let frame = 0

onMounted(() => {
  const el = viewport.value!
  el.addEventListener('scroll', handleScroll, { passive: true })
  // El tamaño cambia con la ventana y con el contenido: el ResizeObserver de cada hijo
  // ya ve crecer una columna al sumar tarjetas, así que basta con vigilar los hijos directos
  resizeObserver = new ResizeObserver(scheduleMeasure)
  resizeObserver.observe(el)
  observeChildren()
  mutationObserver = new MutationObserver(() => {
    observeChildren()
    scheduleMeasure()
  })
  mutationObserver.observe(el, { childList: true })
  measure()
})

onBeforeUnmount(() => {
  viewport.value?.removeEventListener('scroll', handleScroll)
  resizeObserver?.disconnect()
  mutationObserver?.disconnect()
  cancelAnimationFrame(frame)
  clearTimeout(hideTimer)
})

// #############
// Funciones
// #############
/** Agrupa las mediciones pedidas por los observers en una por cuadro (al arrastrar llegan muchas). */
const scheduleMeasure = () => {
  if (frame) return
  frame = requestAnimationFrame(() => {
    frame = 0
    measure()
  })
}

const observeChildren = () => {
  for (const child of Array.from(viewport.value?.children ?? [])) resizeObserver?.observe(child)
}

/** Calcula largo y posición de la línea según el scroll actual. */
const measure = () => {
  const el = viewport.value
  if (!el) return
  const client = horizontal.value ? el.clientWidth : el.clientHeight
  const total = horizontal.value ? el.scrollWidth : el.scrollHeight
  const scrolled = horizontal.value ? el.scrollLeft : el.scrollTop
  overflowing.value = total > client + 1
  if (!overflowing.value) return
  size.value = Math.max(MIN_THUMB, (client / total) * client)
  offset.value = (scrolled / (total - client)) * (client - size.value)
}

const flash = () => {
  recentlyScrolled.value = true
  clearTimeout(hideTimer)
  hideTimer = setTimeout(() => (recentlyScrolled.value = false), HIDE_DELAY)
}

/** Cuánto scroll equivale a mover la línea 1 px. */
const scrollPerPixel = () => {
  const el = viewport.value!
  const client = horizontal.value ? el.clientWidth : el.clientHeight
  const total = horizontal.value ? el.scrollWidth : el.scrollHeight
  return (total - client) / Math.max(1, client - size.value)
}

// #############
// Event handlers
// #############
const handleScroll = () => {
  measure()
  flash()
}

let dragStart = 0
let scrollStart = 0

const handleThumbDown = (e: PointerEvent) => {
  if (e.button !== 0) return
  e.preventDefault()
  e.stopPropagation()
  const el = viewport.value!
  dragging.value = true
  dragStart = horizontal.value ? e.clientX : e.clientY
  scrollStart = horizontal.value ? el.scrollLeft : el.scrollTop
  ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
}

const handleThumbMove = (e: PointerEvent) => {
  if (!dragging.value) return
  const delta = ((horizontal.value ? e.clientX : e.clientY) - dragStart) * scrollPerPixel()
  const el = viewport.value!
  if (horizontal.value) el.scrollLeft = scrollStart + delta
  else el.scrollTop = scrollStart + delta
}

const handleThumbUp = (e: PointerEvent) => {
  dragging.value = false
  ;(e.target as HTMLElement).releasePointerCapture?.(e.pointerId)
  flash()
}

// Clic en el carril (fuera de la línea): avanza o retrocede una página hacia el clic
const handleTrackDown = (e: PointerEvent) => {
  const el = viewport.value!
  const rect = track.value!.getBoundingClientRect()
  const pos = horizontal.value ? e.clientX - rect.left : e.clientY - rect.top
  const page = (horizontal.value ? el.clientWidth : el.clientHeight) * 0.9
  const dir = pos < offset.value ? -1 : 1
  el.scrollBy({ [horizontal.value ? 'left' : 'top']: dir * page, behavior: 'smooth' })
}

defineExpose({ viewport })
</script>

<template>
  <div class="scroll-area" :class="[`axis-${axis}`, `bar-${bar}`]">
    <div ref="viewport" class="viewport" :class="viewportClass">
      <slot />
    </div>

    <!-- Carril invisible (zona para acercar el mouse) con la línea visible dentro -->
    <div
      v-show="overflowing"
      ref="track"
      class="track"
      aria-hidden="true"
      @pointerenter="nearBar = true"
      @pointerleave="nearBar = false"
      @pointerdown.self="handleTrackDown"
    >
      <div
        class="thumb"
        :class="{ 'is-visible': visible, 'is-dragging': dragging }"
        :style="thumbStyle"
        @pointerdown="handleThumbDown"
        @pointermove="handleThumbMove"
        @pointerup="handleThumbUp"
        @pointercancel="handleThumbUp"
      />
    </div>
  </div>
</template>

<style scoped>
.scroll-area {
  position: relative;
  min-width: 0;
  min-height: 0;
}

.viewport {
  scrollbar-width: none; /* Firefox */
}

.viewport::-webkit-scrollbar {
  display: none;
}

.axis-x .viewport {
  overflow-x: auto;
  overflow-y: hidden;
}

.axis-y {
  display: flex;
  flex-direction: column;
}

.axis-y .viewport {
  flex: 1;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
}

/* Carril: zona de 12px junto al borde; no tapa clics salvo en esa franja */
.track {
  position: absolute;
  z-index: 5;
}

.axis-x .track {
  left: 0;
  right: 0;
  height: 0.75rem;
}

.axis-x.bar-start .track {
  top: 0;
}

.axis-x.bar-end .track {
  bottom: 0;
}

.axis-y .track {
  top: 0;
  bottom: 0;
  width: 0.75rem;
}

.axis-y.bar-start .track {
  left: 0;
}

.axis-y.bar-end .track {
  right: 0;
}

/* Línea: aparece rápido y se desvanece lento; al acercarse engrosa (escala, sin mover nada) */
.thumb {
  position: absolute;
  border-radius: 9999px;
  background: var(--color-primary);
  opacity: 0;
  cursor: grab;
  transition: opacity 900ms ease, scale 200ms ease;
}

.axis-x .thumb {
  left: 0;
  top: 50%;
  height: 3px;
  margin-top: -1.5px;
  transform-origin: left center;
}

.axis-y .thumb {
  top: 0;
  left: 50%;
  width: 3px;
  margin-left: -1.5px;
}

.thumb.is-visible {
  opacity: 0.85;
  transition: opacity 200ms ease, scale 200ms ease;
}

.track:hover .thumb,
.thumb.is-dragging {
  opacity: 1;
}

.axis-x .track:hover .thumb,
.axis-x .thumb.is-dragging {
  scale: 1 1.7;
}

.axis-y .track:hover .thumb,
.axis-y .thumb.is-dragging {
  scale: 1.7 1;
}

.thumb.is-dragging {
  cursor: grabbing;
}

@media (prefers-reduced-motion: reduce) {
  .thumb,
  .thumb.is-visible {
    transition: none;
  }
}
</style>
