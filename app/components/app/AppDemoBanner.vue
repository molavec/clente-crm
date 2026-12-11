<script setup lang="ts">
// #############
// Composables
// #############
const config = useRuntimeConfig()

// #############
// Estado reactivo
// #############
const dismissed = ref(false)
</script>

<template>
  <div v-if="config.public.demoMode && !dismissed" role="alert" class="alert alert-warning alert-soft rounded-none demo-banner">
    <span>
      <strong>Demo pública:</strong> los datos se reinician cada día. No ingreses información real.
    </span>
    <button class="btn btn-ghost btn-xs" aria-label="Cerrar aviso" @click="dismissed = true">✕</button>
  </div>
</template>

<style scoped>
.demo-banner {
  justify-content: space-between;
  padding-block: 0.5rem;
}
</style>
