<!-- Mismo wordmark que el panel lateral del CRM: "Clente CRM" con CRM en verde -->
<script setup lang="ts">
// #############
// Composables
// #############
const baseURL = useRuntimeConfig().app.baseURL
</script>

<template>
  <span class="flex items-center gap-2">
    <img :src="`${baseURL}clente-logo.svg`" alt="" class="size-7 dark:hidden">
    <img :src="`${baseURL}clente-logo-white.svg`" alt="" class="size-7 hidden dark:block">
    <span class="text-lg font-semibold tracking-tight whitespace-nowrap text-highlighted">Clente <span class="text-primary">CRM</span></span>
  </span>
</template>
