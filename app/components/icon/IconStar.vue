<script setup lang="ts">
/** Estrella del contacto, correo o teléfono principal: rellena (es el principal) o de contorno (marcarlo). */

// #############
// Props & emits
// #############
withDefaults(defineProps<{ filled?: boolean }>(), { filled: false })
</script>

<template>
  <svg
    viewBox="0 0 24 24"
    class="icon-star"
    :fill="filled ? 'currentColor' : 'none'"
    :stroke="filled ? undefined : 'currentColor'"
    :stroke-width="filled ? undefined : 1.75"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M12 2.5l2.94 5.96 6.56.95-4.75 4.63 1.12 6.54L12 17.5l-5.87 3.08 1.12-6.54L2.5 9.41l6.56-.95z" />
  </svg>
</template>

<style scoped>
.icon-star {
  width: 1em;
  height: 1em;
  flex-shrink: 0;
}
</style>
