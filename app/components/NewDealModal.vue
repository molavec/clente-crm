<script setup lang="ts">
const props = defineProps<{ stages: BoardStage[] }>()
const emit = defineEmits<{ created: [] }>()

const dialog = ref<HTMLDialogElement>()
const saving = ref(false)
const error = ref('')

const emptyForm = () => ({
  title: '',
  value: 0,
  stageId: props.stages[0]?.id ?? '',
  contactName: '',
  contactEmail: '',
  company: '',
})
const form = reactive(emptyForm())

function open() {
  Object.assign(form, emptyForm())
  error.value = ''
  dialog.value?.showModal()
}

async function submit() {
  saving.value = true
  error.value = ''
  try {
    await $fetch('/api/deals', {
      method: 'POST',
      body: {
        title: form.title,
        value: Number(form.value) || 0,
        stageId: form.stageId,
        // Los campos vacíos se omiten para que pasen la validación de opcionales
        contactName: form.contactName || undefined,
        contactEmail: form.contactEmail || undefined,
        company: form.company || undefined,
      },
    })
    dialog.value?.close()
    emit('created')
  } catch (e) {
    error.value = (e as { statusMessage?: string }).statusMessage ?? 'No se pudo crear la oportunidad'
  } finally {
    saving.value = false
  }
}

defineExpose({ open })
</script>

<template>
  <dialog ref="dialog" class="modal">
    <form class="modal-box form" @submit.prevent="submit">
      <h3 class="text-lg font-bold">Nueva oportunidad</h3>

      <label class="floating-label">
        <span>Título</span>
        <input v-model="form.title" class="input w-full" placeholder="Título" required>
      </label>

      <div class="row">
        <label class="floating-label">
          <span>Valor</span>
          <input v-model.number="form.value" type="number" min="0" class="input w-full" placeholder="Valor">
        </label>
        <select v-model="form.stageId" class="select w-full" required>
          <option v-for="stage in stages" :key="stage.id" :value="stage.id">{{ stage.name }}</option>
        </select>
      </div>

      <div class="divider text-xs">Contacto (opcional)</div>

      <label class="floating-label">
        <span>Nombre</span>
        <input v-model="form.contactName" class="input w-full" placeholder="Nombre del contacto">
      </label>
      <div class="row">
        <label class="floating-label">
          <span>Email</span>
          <input v-model="form.contactEmail" type="email" class="input w-full" placeholder="Email" :disabled="!form.contactName">
        </label>
        <label class="floating-label">
          <span>Empresa</span>
          <input v-model="form.company" class="input w-full" placeholder="Empresa" :disabled="!form.contactName">
        </label>
      </div>

      <p v-if="error" class="text-error text-sm">{{ error }}</p>

      <div class="modal-action">
        <button type="button" class="btn btn-ghost" @click="dialog?.close()">Cancelar</button>
        <button type="submit" class="btn btn-primary" :disabled="saving">
          <span v-if="saving" class="loading loading-spinner loading-sm" />
          Crear
        </button>
      </div>
    </form>
    <form method="dialog" class="modal-backdrop"><button>cerrar</button></form>
  </dialog>
</template>

<style scoped>
.form {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.75rem;
}
</style>
