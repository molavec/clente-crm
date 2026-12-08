<script setup lang="ts">
// #############
// Composables
// #############
useHead({ titleTemplate: (title) => (title ? `${title} · nuxtcrm` : 'nuxtcrm') })
</script>

<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>
