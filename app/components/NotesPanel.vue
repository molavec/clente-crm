<script setup lang="ts">
// #############
// Composables
// #############
const notesApi = useNotes()
const attachmentsApi = useAttachments()

// #############
// Props & emits
// #############
const props = defineProps<{
  /** Dueño de las notas: recurso e id. */
  resource: NoteResource
  id: string
  /** Muestra de qué deal viene cada nota (útil en la vista de contacto). */
  showSource?: boolean
}>()

// #############
// Estado reactivo
// #############
const content = ref('')
const saving = ref(false)
const error = ref('')
/** Archivos ya subidos que se enlazan a la nota al guardarla. */
const draftFiles = ref<NoteAttachment[]>([])
const uploading = ref(false)
const fileInput = ref<HTMLInputElement | null>(null)
/** Nota que se está editando y su texto en edición. */
const editingId = ref<string | null>(null)
const editContent = ref('')
const editSaving = ref(false)
const editError = ref('')

// #############
// Carga de datos
// #############
const { data: notes, pending, error: loadError, refresh } = await useNoteList(() => props.resource, () => props.id)
const { data: attachmentStatus } = await useAttachmentStatus()

// #############
// Event handlers
// #############
const addNote = async () => {
  if (!content.value.trim()) return
  saving.value = true
  error.value = ''
  try {
    await notesApi.create(props.resource, props.id, content.value, draftFiles.value.map((f) => f.id))
    content.value = ''
    draftFiles.value = []
    await refresh()
  } catch (e) {
    error.value = getErrorMessage(e, 'No se pudo guardar la nota')
  } finally {
    saving.value = false
  }
}

const handleFiles = async (event: Event) => {
  const target = event.target as HTMLInputElement
  const files = Array.from(target.files ?? [])
  target.value = ''
  if (!files.length) return
  uploading.value = true
  error.value = ''
  try {
    for (const file of files) draftFiles.value.push(await attachmentsApi.upload(file))
  } catch (e) {
    error.value = getErrorMessage(e, 'No se pudo subir el archivo')
  } finally {
    uploading.value = false
  }
}

const handleStartEdit = (note: Note) => {
  editingId.value = note.id
  editContent.value = note.content
  editError.value = ''
}

const handleCancelEdit = () => {
  editingId.value = null
}

const handleSaveEdit = async () => {
  if (!editingId.value || !editContent.value.trim()) return
  editSaving.value = true
  editError.value = ''
  try {
    await notesApi.update(editingId.value, editContent.value)
    editingId.value = null
    await refresh()
  } catch (e) {
    editError.value = getErrorMessage(e, 'No se pudo guardar el cambio')
  } finally {
    editSaving.value = false
  }
}

const handleRemoveDraft = async (file: NoteAttachment) => {
  draftFiles.value = draftFiles.value.filter((f) => f.id !== file.id)
  await attachmentsApi.remove(file.id).catch(() => undefined)
}
</script>

<template>
  <section class="notes">
    <h2 class="font-semibold">Notas <span class="opacity-50 font-normal">({{ notes.length }})</span></h2>

    <form class="composer" @submit.prevent="addNote">
      <textarea
        v-model="content"
        class="textarea w-full"
        rows="3"
        placeholder="Escribe una nota…"
        @keydown.ctrl.enter="addNote"
        @keydown.meta.enter="addNote"
      />
      <NoteAttachmentList :attachments="draftFiles" @remove="handleRemoveDraft" />
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <template v-if="attachmentStatus.enabled">
            <button type="button" class="btn btn-sm btn-ghost" :disabled="uploading" @click="fileInput?.click()">
              <span v-if="uploading" class="loading loading-spinner loading-xs" />
              Adjuntar
            </button>
            <input ref="fileInput" type="file" multiple class="hidden" :accept="ATTACHMENT_ACCEPT" @change="handleFiles">
          </template>
          <span class="text-xs opacity-50">Ctrl + Enter para guardar</span>
        </div>
        <button type="submit" class="btn btn-sm btn-primary" :disabled="saving || uploading || !content.trim()">
          <span v-if="saving" class="loading loading-spinner loading-xs" />
          Agregar nota
        </button>
      </div>
      <p v-if="!attachmentStatus.enabled" class="text-xs opacity-60">
        {{ attachmentsDisabledMessage(attachmentStatus.reason) }}
      </p>
      <p v-if="error" class="text-error text-sm">{{ error }}</p>
    </form>

    <div v-if="loadError" class="alert alert-error text-sm">No se pudieron cargar las notas.</div>
    <p v-else-if="!pending && notes.length === 0" class="empty">Todavía no hay notas.</p>

    <ul v-else class="list">
      <li v-for="note in notes" :key="note.id" class="note bg-success/10 border border-success/25">
        <div class="meta">
          <span class="font-medium">{{ note.author.name }}</span>
          <span v-if="note.author.isSystem" class="badge badge-xs badge-accent">Agente</span>
          <NuxtLink
            v-if="showSource && note.deal"
            :to="`/deals/${note.deal.id}`"
            class="badge badge-xs badge-outline source"
          >
            Deal: {{ note.deal.title }}
          </NuxtLink>
          <time class="time" :datetime="note.createdAt" :title="formatDateTime(note.createdAt)">
            {{ formatRelative(note.createdAt) }}
          </time>
          <button
            v-if="editingId !== note.id"
            type="button"
            class="btn btn-ghost btn-xs"
            @click="handleStartEdit(note)"
          >
            Editar
          </button>
        </div>

        <form v-if="editingId === note.id" class="edit" @submit.prevent="handleSaveEdit">
          <textarea
            v-model="editContent"
            class="textarea w-full"
            rows="3"
            @keydown.ctrl.enter="handleSaveEdit"
            @keydown.meta.enter="handleSaveEdit"
            @keydown.esc="handleCancelEdit"
          />
          <p v-if="editError" class="text-error text-sm">{{ editError }}</p>
          <div class="flex justify-end gap-2">
            <button type="button" class="btn btn-sm btn-ghost" :disabled="editSaving" @click="handleCancelEdit">
              Cancelar
            </button>
            <button type="submit" class="btn btn-sm btn-primary" :disabled="editSaving || !editContent.trim()">
              <span v-if="editSaving" class="loading loading-spinner loading-xs" />
              Guardar
            </button>
          </div>
        </form>
        <p v-else class="content">{{ note.content }}</p>
        <p v-if="note.updatedBy" class="edited" :title="formatDateTime(note.updatedAt)">
          Editada por {{ note.updatedBy.name }} · {{ formatRelative(note.updatedAt) }}
        </p>
        <NoteAttachmentList :note-id="note.id" :attachments="note.attachments" :can-upload="attachmentStatus.enabled" @changed="refresh()" />
      </li>
    </ul>
  </section>
</template>

<style scoped>
.notes {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.composer {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.note {
  border-radius: var(--radius-box);
  padding: 0.75rem;
}

.meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.375rem;
  font-size: 0.8125rem;
}

.source {
  max-width: 14rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.time {
  margin-left: auto;
  font-size: 0.75rem;
  opacity: 0.6;
}

.edit {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-top: 0.375rem;
}

.edited {
  margin-top: 0.25rem;
  font-size: 0.75rem;
  opacity: 0.6;
}

.content {
  margin-top: 0.375rem;
  white-space: pre-wrap; /* respeta los saltos de línea de la nota */
  overflow-wrap: anywhere;
}

.empty {
  opacity: 0.6;
  font-size: 0.875rem;
}
</style>
