<script setup lang="ts">
// #############
// Composables
// #############
const { state, answer } = useConfirm()

// #############
// Estado reactivo
// #############
const dialog = ref<HTMLDialogElement>()

// #############
// Watchers
// #############
watch(state, (value) => {
  if (value) dialog.value?.showModal()
  else dialog.value?.close()
})
</script>

<template>
  <!-- @close cubre Esc y el clic fuera: equivale a cancelar -->
  <dialog ref="dialog" class="modal" @close="state && answer(false)">
    <div v-if="state" class="modal-box">
      <h3 class="text-lg font-bold">{{ state.title }}</h3>
      <p v-if="state.message" class="message">{{ state.message }}</p>
      <div class="modal-action">
        <button class="btn btn-ghost" @click="answer(false)">Cancelar</button>
        <button class="btn" :class="state.danger ? 'btn-error' : 'btn-primary'" @click="answer(true)">
          {{ state.confirmLabel ?? 'Confirmar' }}
        </button>
      </div>
    </div>
    <form method="dialog" class="modal-backdrop"><button>cerrar</button></form>
  </dialog>
</template>

<style scoped>
.message {
  margin-top: 0.75rem;
  opacity: 0.8;
  white-space: pre-line;
}
</style>
