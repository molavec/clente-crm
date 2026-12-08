<script setup lang="ts">
// #############
// Constantes
// #############
export type ContactMode = 'none' | 'existing' | 'new'

export interface DealFormValue {
  title: string
  value: number
  stageId: string
  contactMode: ContactMode
  contactId: string | null
  /** Solo en modo 'new' (alta de deal): contacto y empresa nuevos. */
  contactName: string
  contactEmail: string
  company: string
}

// #############
// Props & emits
// #############
const props = defineProps<{
  initial?: Partial<DealFormValue>
  /** Al editar no se ofrece crear un contacto nuevo. */
  allowNewContact?: boolean
  saving?: boolean
  submitLabel: string
  cancelTo: string
  /** Pipeline sugerido: su primera etapa es la inicial si no viene `initial.stageId`. */
  pipelineId?: string
}>()
const emit = defineEmits<{ submit: [value: DealFormValue] }>()

// #############
// Carga de datos
// #############
// Va antes del estado: la etapa inicial del formulario es la primera cargada
const [{ data: stages }, { data: contacts }, { data: pipelines }] = await Promise.all([useStages(), useContactList(), usePipelineList()])

// #############
// Estado reactivo
// #############
const form = reactive<DealFormValue>({
  title: props.initial?.title ?? '',
  value: props.initial?.value ?? 0,
  stageId: props.initial?.stageId ?? stages.value.find((s) => s.pipelineId === props.pipelineId)?.id ?? stages.value[0]?.id ?? '',
  contactMode: props.initial?.contactMode ?? (props.initial?.contactId ? 'existing' : 'none'),
  contactId: props.initial?.contactId ?? null,
  contactName: '',
  contactEmail: '',
  company: '',
})

// #############
// Computed
// #############
// Con un solo pipeline no hace falta agrupar
const stageGroups = computed(() => groupStagesByPipeline(pipelines.value, stages.value))

const canSubmit = computed(() =>
  form.title.trim()
  && form.stageId
  && (form.contactMode !== 'existing' || form.contactId)
  && (form.contactMode !== 'new' || form.contactName.trim()),
)
</script>

<template>
  <form class="form" @submit.prevent="emit('submit', { ...form, value: Number(form.value) || 0 })">
    <label class="field">
      <span class="label">Título *</span>
      <input v-model="form.title" class="input w-full" required maxlength="300" autofocus>
    </label>
    <div class="row">
      <label class="field">
        <span class="label">Valor</span>
        <input v-model.number="form.value" type="number" min="0" step="1" class="input w-full">
      </label>
      <label class="field">
        <span class="label">Etapa *</span>
        <select v-model="form.stageId" class="select w-full" required>
          <template v-if="stageGroups.length > 1">
            <optgroup v-for="group in stageGroups" :key="group.id" :label="group.name">
              <option v-for="stage in group.stages" :key="stage.id" :value="stage.id">{{ stage.name }}</option>
            </optgroup>
          </template>
          <option v-for="stage in stages" v-else :key="stage.id" :value="stage.id">{{ stage.name }}</option>
        </select>
      </label>
    </div>

    <fieldset class="fieldset">
      <legend class="fieldset-legend">Contacto</legend>
      <div class="modes">
        <label class="mode"><input v-model="form.contactMode" type="radio" value="none" class="radio radio-sm"> Sin contacto</label>
        <label class="mode"><input v-model="form.contactMode" type="radio" value="existing" class="radio radio-sm"> Existente</label>
        <label v-if="allowNewContact" class="mode"><input v-model="form.contactMode" type="radio" value="new" class="radio radio-sm"> Nuevo</label>
      </div>

      <select v-if="form.contactMode === 'existing'" v-model="form.contactId" class="select w-full" required>
        <option :value="null" disabled>Elige un contacto…</option>
        <option v-for="contact in contacts" :key="contact.id" :value="contact.id">
          {{ contact.name }}{{ contact.company ? ` · ${contact.company.name}` : '' }}
        </option>
      </select>

      <div v-if="form.contactMode === 'new'" class="new-contact">
        <input v-model="form.contactName" class="input w-full" placeholder="Nombre y apellidos *" maxlength="200" required>
        <div class="row">
          <input v-model="form.contactEmail" type="email" class="input w-full" placeholder="Email">
          <input v-model="form.company" class="input w-full" placeholder="Empresa (se reutiliza si existe)">
        </div>
      </div>
    </fieldset>

    <div class="actions">
      <NuxtLink :to="cancelTo" class="btn btn-ghost">Cancelar</NuxtLink>
      <button type="submit" class="btn btn-primary" :disabled="saving || !canSubmit">
        <span v-if="saving" class="loading loading-spinner loading-sm" />
        {{ submitLabel }}
      </button>
    </div>
  </form>
</template>

<style scoped>
.form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  max-width: 36rem;
}

.row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
  gap: 1rem;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.modes {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
  margin-bottom: 0.5rem;
}

.mode {
  display: flex;
  align-items: center;
  gap: 0.375rem;
  cursor: pointer;
}

.new-contact {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
}
</style>
