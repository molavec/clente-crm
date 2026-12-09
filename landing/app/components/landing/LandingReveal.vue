<script setup lang="ts">
// #############
// Props & emits
// #############
const emit = defineEmits<{ visible: [] }>()

// #############
// Estado reactivo
// #############
const el = ref<HTMLElement | null>(null)
const visible = ref(false)

// #############
// Ciclo de vida
// #############
onMounted(() => {
  if (!el.value) return
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry?.isIntersecting) return
    visible.value = true
    emit('visible')
    observer.disconnect()
  }, { threshold: 0.15 })
  observer.observe(el.value)
})
</script>

<template>
  <div ref="el" class="reveal" :class="{ 'is-visible': visible }">
    <slot :visible="visible" />
  </div>
</template>
