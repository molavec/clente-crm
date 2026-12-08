<script setup lang="ts">
// #############
// Constantes
// #############
export interface CompanyFormValue {
  name: string
  website: string
  industry: string
}

// #############
// Props & emits
// #############
const props = defineProps<{
  initial?: Partial<CompanyFormValue>
  saving?: boolean
  submitLabel: string
  cancelTo: string
}>()
const emit = defineEmits<{ submit: [value: CompanyFormValue] }>()

// #############
// Estado reactivo
// #############
const form = reactive<CompanyFormValue>({
  name: props.initial?.name ?? '',
  website: props.initial?.website ?? '',
  industry: props.initial?.industry ?? '',
})
</script>

<template>
  <form class="form" @submit.prevent="emit('submit', { ...form })">
    <label class="field">
      <span class="label">Nombre *</span>
      <input v-model="form.name" class="input w-full" required maxlength="200" autofocus>
    </label>
    <label class="field">
      <span class="label">Industria</span>
      <input v-model="form.industry" class="input w-full" maxlength="100" placeholder="p. ej. Retail, Software">
    </label>
    <label class="field">
      <span class="label">Sitio web</span>
      <input v-model="form.website" class="input w-full" maxlength="500" placeholder="acme.com">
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

.field {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
}
</style>
