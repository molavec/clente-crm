<script setup lang="ts">
// #############
// Props & emits
// #############
defineProps<{ items: Breadcrumb[] }>()
</script>

<template>
  <nav class="breadcrumbs text-sm crumbs" aria-label="Migas de pan">
    <ul>
      <li v-for="(item, i) in items" :key="i">
        <NuxtLink v-if="item.to" :to="item.to">{{ item.label }}</NuxtLink>
        <span v-else aria-current="page" class="current">{{ item.label }}</span>
      </li>
    </ul>
  </nav>
</template>

<style scoped>
.crumbs {
  margin-bottom: 0.75rem;
}

.current {
  max-width: 20rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  opacity: 0.7;
}
</style>
