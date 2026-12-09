<script setup lang="ts">
// #############
// Composables
// #############
useHead({ titleTemplate: (title) => (title ? `${title} · clentecrm` : 'clentecrm') })
</script>

<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>
