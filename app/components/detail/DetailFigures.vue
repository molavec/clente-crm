<script setup lang="ts">
/**
 * Cifras del encabezado de una ficha, separadas por líneas verticales.
 * Cada cifra es un `<div><dt>…</dt><dd>…</dd></div>` en el slot; `.sub` es una
 * segunda línea pequeña dentro del `<dd>` (p. ej. la fecha bajo "En 5 días").
 */

// #############
// Props & emits
// #############
withDefaults(defineProps<{
  /** Columnas de igual ancho y texto más chico (panel del tablero). */
  compact?: boolean
}>(), { compact: false })
</script>

<template>
  <dl class="figures" :class="{ compact }">
    <slot />
  </dl>
</template>

<style scoped>
.figures {
  display: grid;
  grid-auto-columns: auto;
  grid-auto-flow: column;
}

.figures > :slotted(div) {
  min-width: 0;
  padding: 0 clamp(0.875rem, 2vw, 1.5rem);
  border-left: 1px solid var(--color-base-300);
}

.figures > :slotted(div:first-child) {
  padding-left: 0;
  border-left: 0;
}

.figures > :slotted(div:last-child) {
  padding-right: 0;
}

.figures :slotted(dt) {
  font-size: 0.75rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  opacity: 0.6;
}

.figures :slotted(dd) {
  margin-top: 0.25rem;
  font-size: 1.25rem;
  font-weight: 600;
  line-height: 1.25;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

/* :deep y no :slotted: en la ficha el .sub va dentro de un InlineField (slot anidado) */
.figures :deep(.sub) {
  display: block;
  font-size: 0.75rem;
  font-weight: 400;
  opacity: 0.6;
}

/* Compacta */
.compact {
  grid-auto-columns: minmax(0, 1fr);
}

.compact > :slotted(div) {
  padding: 0 0.875rem;
}

.compact :slotted(dt) {
  font-size: 0.6875rem;
}

.compact :slotted(dd) {
  font-size: 1.125rem;
}

@media (max-width: 28rem) {
  .compact > :slotted(div) {
    padding: 0 0.5rem;
  }

  .compact :slotted(dd) {
    font-size: 1rem;
  }
}
</style>
