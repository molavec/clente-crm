<script setup lang="ts">
/**
 * Panel lateral derecho con fondo oscurecido. Se cierra con el fondo, con Escape
 * o con el botón ✕ del contenido (que emite `close` desde el padre).
 * `after-leave` avisa cuando terminó de salir (p. ej. para navegar después).
 */

// #############
// Props & emits
// #############
const props = withDefaults(defineProps<{
  open: boolean
  /** Nombre accesible del diálogo. */
  label: string
  /** Ancho máximo (CSS); en pantallas angostas ocupa todo el ancho. */
  width?: string
}>(), { width: '30rem' })

const emit = defineEmits<{ 'close': [], 'after-leave': [] }>()

// #############
// Ciclo de vida
// #############
onMounted(() => window.addEventListener('keydown', handleKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', handleKeydown))

// #############
// Event handlers
// #############
const handleKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && props.open) emit('close')
}
</script>

<template>
  <Teleport to="body">
    <Transition name="fade">
      <div v-if="open" class="backdrop" @click="emit('close')" />
    </Transition>
    <Transition name="slide" @after-leave="emit('after-leave')">
      <aside v-if="open" class="panel" :style="{ width: `min(${width}, 100vw)` }" role="dialog" :aria-label="label">
        <slot />
      </aside>
    </Transition>
  </Teleport>
</template>

<style scoped>
.backdrop {
  position: fixed;
  inset: 0;
  z-index: 40;
  background: rgb(0 0 0 / 0.35);
}

.panel {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  z-index: 50;
  display: flex;
  flex-direction: column;
  overflow-y: auto;
  border-left: 1px solid var(--color-base-300);
  background: var(--color-base-100);
  box-shadow: -12px 0 32px rgb(0 0 0 / 0.12);
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 200ms ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.slide-enter-active,
.slide-leave-active {
  transition: transform 220ms ease;
}

.slide-enter-from,
.slide-leave-to {
  transform: translateX(100%);
}
</style>
