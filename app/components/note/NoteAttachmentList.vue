<script setup lang="ts">
// #############
// Composables
// #############
const attachmentsApi = useAttachments()

// #############
// Props & emits
// #############
const props = withDefaults(defineProps<{
  attachments: NoteAttachment[]
  /** Nota ya guardada: muestra "Adjuntar archivo" y quita los archivos por su cuenta. Sin él, solo emite `remove`. */
  noteId?: string
  /** false: el despliegue no admite subir archivos (demo o sin almacenamiento): se oculta el botón. */
  canUpload?: boolean
}>(), { canUpload: true })

const emit = defineEmits<{
  changed: []
  remove: [attachment: NoteAttachment]
}>()

// #############
// Estado reactivo
// #############
const input = ref<HTMLInputElement | null>(null)
const uploading = ref(false)
const error = ref('')

// #############
// Event handlers
// #############
const pickFiles = () => input.value?.click()

const handleFiles = async (event: Event) => {
  const target = event.target as HTMLInputElement
  const files = Array.from(target.files ?? [])
  target.value = ''
  if (!files.length || !props.noteId) return
  uploading.value = true
  error.value = ''
  try {
    for (const file of files) await attachmentsApi.upload(file, props.noteId)
  } catch (e) {
    error.value = getErrorMessage(e, 'No se pudo subir el archivo')
  } finally {
    uploading.value = false
    emit('changed')
  }
}

const handleRemove = async (attachment: NoteAttachment) => {
  if (!props.noteId) return emit('remove', attachment)
  error.value = ''
  try {
    await attachmentsApi.remove(attachment.id)
    emit('changed')
  } catch (e) {
    error.value = getErrorMessage(e, 'No se pudo quitar el archivo')
  }
}
</script>

<template>
  <div v-if="attachments.length || (noteId && canUpload)" class="files">
    <ul v-if="attachments.length" class="grid">
      <li v-for="attachment in attachments" :key="attachment.id" class="cell">
        <NoteAttachmentTile :attachment="attachment" removable @remove="handleRemove(attachment)" />
      </li>
    </ul>

    <div v-if="noteId && canUpload" class="actions">
      <button type="button" class="btn btn-xs btn-ghost" :disabled="uploading" @click="pickFiles">
        <span v-if="uploading" class="loading loading-spinner loading-xs" />
        Adjuntar archivo
      </button>
      <input ref="input" type="file" multiple class="hidden" :accept="ATTACHMENT_ACCEPT" @change="handleFiles">
    </div>
    <p v-if="error" class="text-error text-xs">{{ error }}</p>
  </div>
</template>

<style scoped>
.files {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  margin-top: 0.5rem;
}

.grid {
  display: grid;
  /* Cuadros de al menos 8rem: 2 por fila en el panel lateral, más en una ficha ancha */
  grid-template-columns: repeat(auto-fill, minmax(8rem, 1fr));
  gap: 0.5rem;
}

.cell {
  min-width: 0;
}
</style>
