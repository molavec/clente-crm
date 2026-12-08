<script setup lang="ts">
// #############
// Composables
// #############
const { toasts, remove } = useToast()

// #############
// Constantes
// #############
const ALERT_CLASS = {
  success: 'alert-success',
  error: 'alert-error',
  info: 'alert-info',
  warning: 'alert-warning',
} as const
</script>

<template>
  <div class="toast toast-end z-60">
    <TransitionGroup name="toast">
      <div
        v-for="toast in toasts"
        :key="toast.id"
        class="alert shadow-md"
        :class="ALERT_CLASS[toast.type]"
        role="status"
      >
        <span>{{ toast.message }}</span>
        <button class="btn btn-xs btn-ghost" aria-label="Cerrar aviso" @click="remove(toast.id)">✕</button>
      </div>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.toast-enter-active,
.toast-leave-active {
  transition: opacity 200ms ease, transform 200ms ease;
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateY(0.5rem);
}
</style>
