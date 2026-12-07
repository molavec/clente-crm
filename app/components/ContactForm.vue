<script setup lang="ts">
export interface ContactFormValue {
  name: string
  email: string
  phone: string
  companyId: string | null
}

const props = defineProps<{
  initial?: Partial<ContactFormValue>
  saving?: boolean
  submitLabel: string
  cancelTo: string
}>()
const emit = defineEmits<{ submit: [value: ContactFormValue] }>()

const { data: companies } = await useFetch<CompanyRow[]>('/api/companies', { default: () => [] })

const form = reactive<ContactFormValue>({
  name: props.initial?.name ?? '',
  email: props.initial?.email ?? '',
  phone: props.initial?.phone ?? '',
  companyId: props.initial?.companyId ?? null,
})
</script>

<template>
  <form class="form" @submit.prevent="emit('submit', { ...form })">
    <label class="field">
      <span class="label">Nombre *</span>
      <input v-model="form.name" class="input w-full" required maxlength="200" autofocus>
    </label>
    <div class="row">
      <label class="field">
        <span class="label">Email</span>
        <input v-model="form.email" type="email" class="input w-full" maxlength="320">
      </label>
      <label class="field">
        <span class="label">Teléfono</span>
        <input v-model="form.phone" type="tel" class="input w-full" maxlength="50">
      </label>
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
      <button type="submit" class="btn btn-primary" :disabled="saving || !form.name.trim()">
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
