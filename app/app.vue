<script setup lang="ts">
useHead({ titleTemplate: (title) => (title ? `${title} · Mini CRM` : 'Mini CRM') })
</script>

<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>
