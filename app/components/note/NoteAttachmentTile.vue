<script setup lang="ts">
// #############
// Props & emits
// #############
const props = defineProps<{
  attachment: NoteAttachment
  /** Muestra el botón para quitar el archivo. */
  removable?: boolean
}>()

const emit = defineEmits<{ remove: [] }>()

// #############
// Estado reactivo
// #############
const imageFailed = ref(false)

// #############
// Computed
// #############
const url = computed(() => attachmentUrl(props.attachment.id))
const isImage = computed(() => props.attachment.mimeType.startsWith('image/') && !imageFailed.value)
const isPdf = computed(() => props.attachment.mimeType === 'application/pdf')
// Sin barras ni miniaturas del visor, y ajustado al ancho del cuadro
const pdfUrl = computed(() => `${url.value}#toolbar=0&navpanes=0&scrollbar=0&view=FitH`)
const extension = computed(() => props.attachment.name.split('.').pop()?.toUpperCase().slice(0, 5) ?? 'ARCHIVO')
</script>

<template>
  <div class="card card-border bg-base-100 border-base-300 shadow-sm tile">
    <figure class="preview bg-base-300">
      <img
        v-if="isImage"
        :src="url"
        :alt="attachment.name"
        loading="lazy"
        class="media"
        @error="imageFailed = true"
      >
      <iframe
        v-else-if="isPdf"
        :src="pdfUrl"
        :title="attachment.name"
        loading="lazy"
        tabindex="-1"
        class="media pdf"
      />
      <span v-else class="ext text-base-content/50">{{ extension }}</span>

      <!-- Capa clicable: el visor del PDF no debe capturar el clic -->
      <a :href="url" target="_blank" rel="noopener" class="open" :aria-label="`Abrir ${attachment.name}`" />

      <button
        v-if="removable"
        type="button"
        class="btn btn-circle btn-xs remove"
        :aria-label="`Quitar ${attachment.name}`"
        @click="emit('remove')"
      >
        ✕
      </button>
    </figure>

    <div class="caption">
      <a :href="url" target="_blank" rel="noopener" class="name" :title="attachment.name">{{ attachment.name }}</a>
      <span class="size text-base-content/60">{{ formatFileSize(attachment.size) }}</span>
    </div>
  </div>
</template>

<style scoped>
.tile {
  min-width: 0;
  overflow: hidden;
}

.preview {
  position: relative;
  aspect-ratio: 4 / 3;
  overflow: hidden;
}

.media {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.pdf {
  border: 0;
  pointer-events: none;
  background: white;
}

.ext {
  font-size: 1.25rem;
  font-weight: 700;
  letter-spacing: 0.05em;
}

.open {
  position: absolute;
  inset: 0;
}

.remove {
  position: absolute;
  top: 0.25rem;
  right: 0.25rem;
}

.caption {
  border-top: 1px solid var(--color-base-300);
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
  padding: 0.375rem 0.5rem;
  font-size: 0.75rem;
}

.name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 500;
}

.name:hover {
  text-decoration: underline;
}
</style>
