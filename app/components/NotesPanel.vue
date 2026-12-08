<script setup lang="ts">
// #############
// Composables
// #############
const notesApi = useNotes()

// #############
// Props & emits
// #############
const props = defineProps<{
  /** Endpoint de notas, p. ej. /api/contacts/<id>/notes (GET lista, POST crea). */
  url: string
  /** Muestra de qué deal viene cada nota (útil en la vista de contacto). */
  showSource?: boolean
}>()

// #############
// Estado reactivo
// #############
const content = ref('')
const saving = ref(false)
const error = ref('')

// #############
// Carga de datos
// #############
const { data: notes, pending, error: loadError, refresh } = await useNoteList(() => props.url)

// #############
// Event handlers
// #############
const addNote = async () => {
  if (!content.value.trim()) return
  saving.value = true
  error.value = ''
  try {
    await notesApi.create(props.url, content.value)
    content.value = ''
    await refresh()
  } catch (e) {
    error.value = (e as { statusMessage?: string }).statusMessage ?? 'No se pudo guardar la nota'
  } finally {
    saving.value = false
  }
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
      <div class="flex items-center justify-between gap-2">
        <span class="text-xs opacity-50">Ctrl + Enter para guardar</span>
        <button type="submit" class="btn btn-sm btn-primary" :disabled="saving || !content.trim()">
          <span v-if="saving" class="loading loading-spinner loading-xs" />
          Agregar nota
        </button>
      </div>
      <p v-if="error" class="text-error text-sm">{{ error }}</p>
    </form>

    <div v-if="loadError" class="alert alert-error text-sm">No se pudieron cargar las notas.</div>
    <p v-else-if="!pending && notes.length === 0" class="empty">Todavía no hay notas.</p>

    <ul v-else class="list">
      <li v-for="note in notes" :key="note.id" class="note bg-base-200">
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
        </div>
        <p class="content">{{ note.content }}</p>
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
