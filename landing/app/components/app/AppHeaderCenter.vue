<script setup lang="ts">
// #############
// Composables
// #############
const route = useRoute()

// #############
// Computed
// #############
const items = computed(() => [
  { label: 'Home', to: '/', active: route.path === '/' },
  { label: 'Docs', to: '/docs/primeros-pasos/introduccion', active: route.path.startsWith('/docs') },
  { label: 'Blog', to: '/blog', active: route.path.startsWith('/blog') },
])
</script>

<template>
  <UNavigationMenu :items="items" variant="link" class="justify-center" />
</template>
