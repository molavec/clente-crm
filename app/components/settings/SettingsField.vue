<script setup lang="ts">
/**
 * Campo de la configuración: etiqueta, control (slot) y ayuda. Con `soon` el
 * control se ve pero queda deshabilitado, con el badge "Próximamente".
 */

// #############
// Props & emits
// #############
defineProps<{
  label: string
  hint?: string
  /** Opción prevista que aún no tiene efecto. */
  soon?: boolean
}>()
</script>

<template>
  <fieldset class="fieldset settings-field" :disabled="soon" :class="{ 'is-soon': soon }">
    <legend class="fieldset-legend">
      {{ label }}
      <span v-if="soon" class="badge badge-ghost badge-sm" title="Se puede ver, pero aún no tiene efecto">Próximamente</span>
    </legend>
    <slot />
    <p v-if="hint" class="label whitespace-normal">{{ hint }}</p>
  </fieldset>
</template>

<style scoped>
.settings-field {
  max-width: 32rem;
}

.is-soon > :not(legend) {
  opacity: 0.6;
}
</style>
