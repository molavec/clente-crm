<script setup lang="ts">
/**
 * Correos o teléfonos de solo lectura (pareja de ContactValuesField): cada uno
 * como enlace mailto:/tel:, con su tipo entre paréntesis si lo tiene y una
 * estrella en el principal (el primero) cuando hay más de uno.
 */
// #############
// Props & emits
// #############
const props = defineProps<{
  kind: ContactValueKind
  values: ContactValue[] | string[]
}>()

// #############
// Computed
// #############
const items = computed(() => props.values.map((v): { value: string, label?: string } => (typeof v === 'string' ? { value: v } : v)))
// #############
// Funciones
// #############
const href = (value: string) => (props.kind === 'email' ? `mailto:${value}` : `tel:${phoneDigits(value)}`)
</script>

<template>
  <ul v-if="items.length" class="flex flex-col gap-0.5">
    <li v-for="(item, i) in items" :key="`${i}-${item.value}`" class="item">
      <a :href="href(item.value)" class="link link-hover">{{ item.value }}</a>
      <span v-if="item.label" class="type">({{ contactLabel(kind, item.label) }})</span>
      <span v-if="i === 0 && items.length > 1" class="star text-warning" title="Principal">
        <IconStar filled />
        <span class="sr-only">Principal</span>
      </span>
    </li>
  </ul>
  <span v-else>—</span>
</template>

<style scoped>
.item {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0 0.375rem;
  min-width: 0;
  overflow-wrap: anywhere;
}

.type {
  opacity: 0.5;
  font-size: 0.8125rem;
}

.star {
  display: inline-flex;
  font-size: 0.8125rem;
}
</style>
