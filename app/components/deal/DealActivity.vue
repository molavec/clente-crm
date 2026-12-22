<script setup lang="ts">
// #############
// Constantes
// #############
const TYPE_LABEL: Record<string, string> = {
  note: 'Registro',
  note_added: 'Nota',
  note_edited: 'Nota editada',
  stage_change: 'Cambio de etapa',
  mcp_action: 'Agente MCP',
}

// #############
// Props & emits
// #############
const props = defineProps<{ dealId: string }>()

// #############
// Carga de datos
// #############
const { data: activities, error } = await useDealActivities(() => props.dealId)
</script>

<template>
  <section>
    <h2 class="font-semibold mb-3">Historial</h2>
    <div v-if="error" class="alert alert-error text-sm">No se pudo cargar el historial.</div>
    <p v-else-if="activities.length === 0" class="text-sm opacity-60">Sin actividad.</p>
    <ul v-else class="timeline timeline-vertical timeline-compact">
      <li v-for="(activity, i) in activities" :key="activity.id">
        <hr v-if="i > 0">
        <div class="timeline-middle">
          <span class="dot" :class="`dot-${activity.type}`" />
        </div>
        <div class="timeline-end entry">
          <div class="text-xs opacity-60">
            {{ TYPE_LABEL[activity.type] ?? activity.type }}<template v-if="activity.author"> · {{ activity.author.name }}</template> ·
            <time :datetime="activity.createdAt" :title="formatDateTime(activity.createdAt)">
              {{ formatRelative(activity.createdAt) }}
            </time>
          </div>
          <div class="text-sm">{{ activity.content }}</div>
        </div>
        <hr v-if="i < activities.length - 1">
      </li>
    </ul>
  </section>
</template>

<style scoped>
.entry {
  margin-bottom: 0.75rem;
}

.dot {
  display: block;
  width: 0.625rem;
  height: 0.625rem;
  border-radius: 9999px;
  background-color: var(--color-base-content);
  opacity: 0.4;
}

.dot-stage_change {
  background-color: var(--color-primary);
  opacity: 1;
}

.dot-note_added,
.dot-note_edited {
  background-color: var(--color-success);
  opacity: 1;
}

.dot-mcp_action {
  background-color: var(--color-accent);
  opacity: 1;
}
</style>
