<script setup lang="ts">
/** Cambio de la propia contraseña (grupo "Mi cuenta" de la configuración). */

// #############
// Composables
// #############
const toast = useToast()
const auth = useAuth()

// #############
// Constantes
// #############
const MIN_PASSWORD = 10

// #############
// Estado reactivo
// #############
const form = reactive({ currentPassword: '', password: '', confirmation: '' })
const submitting = ref(false)
const error = ref<string | null>(null)

// #############
// Carga de datos
// #############
const { data: me, refresh } = useMe()

// #############
// Computed
// #############
// Las cuentas creadas con Google no tienen contraseña: la definen aquí
const hasPassword = computed(() => me.value?.hasPassword ?? true)

// #############
// Event handlers
// #############
const handleSubmit = async () => {
  if (submitting.value) return
  if (form.password !== form.confirmation) {
    error.value = 'Las contraseñas no coinciden.'
    return
  }
  submitting.value = true
  error.value = null
  try {
    await auth.changePassword({ currentPassword: form.currentPassword, password: form.password })
    Object.assign(form, { currentPassword: '', password: '', confirmation: '' })
    toast.success('Contraseña guardada')
    await refresh()
  } catch (e) {
    error.value = getErrorMessage(e, 'No se pudo cambiar la contraseña.')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <SettingsSection
    :title="hasPassword ? 'Cambiar contraseña' : 'Definir contraseña'"
    description="Al guardar se cierran tus sesiones en otros dispositivos."
  >
    <form class="password-form" @submit.prevent="handleSubmit">
      <div v-if="error" role="alert" class="alert alert-error alert-soft text-sm">{{ error }}</div>
      <SettingsField v-if="hasPassword" label="Contraseña actual">
        <input v-model="form.currentPassword" type="password" class="input w-full" autocomplete="current-password" required>
      </SettingsField>
      <SettingsField label="Contraseña nueva" :hint="`Al menos ${MIN_PASSWORD} caracteres.`">
        <input v-model="form.password" type="password" class="input w-full" autocomplete="new-password" required :minlength="MIN_PASSWORD">
      </SettingsField>
      <SettingsField label="Repite la contraseña nueva">
        <input v-model="form.confirmation" type="password" class="input w-full" autocomplete="new-password" required :minlength="MIN_PASSWORD">
      </SettingsField>
      <div>
        <button type="submit" class="btn btn-primary" :disabled="submitting">
          <span v-if="submitting" class="loading loading-spinner loading-sm" />
          Guardar contraseña
        </button>
      </div>
    </form>
  </SettingsSection>
</template>

<style scoped>
.password-form {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
</style>
