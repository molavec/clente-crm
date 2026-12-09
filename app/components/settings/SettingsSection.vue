<script setup lang="ts">
// #############
// Props & emits
// #############
defineProps<{
  title: string
  description?: string
}>()
</script>

<template>
  <section class="card bg-base-100 shadow-sm">
    <div class="card-body">
      <h2 class="card-title text-base">{{ title }}</h2>
      <p v-if="description" class="text-sm opacity-60">{{ description }}</p>
      <div class="fields">
        <slot />
      </div>
    </div>
  </section>
</template>

<style scoped>
.fields {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  margin-top: 0.5rem;
}
</style>
