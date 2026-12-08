<script setup lang="ts">
// #############
// Constantes
// #############
export interface ContactFormValue {
  firstName: string
  lastName: string | null
  emails: ContactValue[]
  phones: ContactValue[]
  companyId: string | null
}

// #############
// Props & emits
// #############
const props = defineProps<{
  initial?: Partial<ContactFormValue>
  saving?: boolean
  submitLabel: string
  cancelTo: string
}>()
const emit = defineEmits<{ submit: [value: ContactFormValue] }>()

// #############
// Estado reactivo
// #############
// Se escribe el nombre completo: la primera palabra es el nombre y el resto los apellidos
const fullNameDraft = ref(props.initial?.firstName ? fullName({ firstName: props.initial.firstName, lastName: props.initial.lastName ?? null }) : '')
const form = reactive({
  emails: props.initial?.emails?.map((v) => ({ ...v })) ?? [{ value: '', label: DEFAULT_LABEL.email }],
  phones: props.initial?.phones?.map((v) => ({ ...v })) ?? [{ value: '', label: DEFAULT_LABEL.phone }],
  companyId: props.initial?.companyId ?? null,
})

// #############
// Carga de datos
// #############
const { data: companies } = await useCompanyList()

// #############
// Computed
// #############
const parts = computed(() => capitalizePersonName(splitFullName(fullNameDraft.value)))

// #############
// Event handlers
// #############
const submit = () => {
  // Copia sin las filas vacías
  const filled = (list: ContactValue[]) => list.filter((v) => v.value.trim()).map((v) => ({ ...v }))
  emit('submit', { ...parts.value, emails: filled(form.emails), phones: filled(form.phones), companyId: form.companyId })
}
</script>

<template>
  <form class="form" @submit.prevent="submit">
    <label class="field">
      <span class="label">Nombre completo *</span>
      <input v-model="fullNameDraft" class="input w-full" required maxlength="250" placeholder="Nombre y apellidos" autofocus>
      <span v-if="parts.firstName" class="hint">
        Nombre: <strong>{{ parts.firstName }}</strong>
        · Apellidos: <strong>{{ parts.lastName ?? '—' }}</strong>
        <span class="opacity-70">(podrás ajustarlos en la ficha)</span>
      </span>
    </label>
    <div class="field">
      <span class="label">Correos</span>
      <ContactValuesInput v-model="form.emails" kind="email" />
    </div>
    <div class="field">
      <span class="label">Teléfonos</span>
      <ContactValuesInput v-model="form.phones" kind="phone" />
      <span class="hint">El primero de cada lista es el principal.</span>
    </div>
    <label class="field">
      <span class="label">Empresa</span>
      <select v-model="form.companyId" class="select w-full">
        <option :value="null">Sin empresa</option>
        <option v-for="company in companies" :key="company.id" :value="company.id">{{ company.name }}</option>
      </select>
      <span class="hint">¿No está? <NuxtLink to="/companies/new" class="link">Crea la empresa</NuxtLink> primero.</span>
    </label>

    <div class="actions">
      <NuxtLink :to="cancelTo" class="btn btn-ghost">Cancelar</NuxtLink>
      <button type="submit" class="btn btn-primary" :disabled="saving || !parts.firstName">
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

.field {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.hint {
  font-size: 0.75rem;
  opacity: 0.7;
}

.actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
}
</style>
