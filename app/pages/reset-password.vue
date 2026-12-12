<script setup lang="ts">
// #############
// Composables
// #############
definePageMeta({ layout: 'auth' })
useHead({ title: 'Nueva contraseña' })

const auth = useAuth()

// #############
// Constantes
// #############
const MIN_PASSWORD = 10

// #############
// Estado reactivo
// #############
const form = reactive({ password: '', confirmation: '' })
/** Token del enlace; va en el fragmento (#token=…), que solo ve el navegador. */
const token = ref<string | null>(null)
const ready = ref(false)
const done = ref(false)
const submitting = ref(false)
const error = ref<string | null>(null)

// #############
// Ciclo de vida
// #############
onMounted(() => {
  token.value = new URLSearchParams(window.location.hash.slice(1)).get('token')
  ready.value = true
})

// #############
// Event handlers
// #############
const handleSubmit = async () => {
  if (submitting.value || !token.value) return
  if (form.password !== form.confirmation) {
    error.value = 'Las contraseñas no coinciden.'
    return
  }
  submitting.value = true
  error.value = null
  try {
    await auth.resetPassword({ token: token.value, password: form.password })
    done.value = true
  } catch (e) {
    error.value = getErrorMessage(e, 'No se pudo guardar la contraseña.')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <header>
      <h1 class="text-xl font-bold">Nueva contraseña</h1>
      <p class="text-sm opacity-70">Elige la contraseña con la que vas a entrar.</p>
    </header>

    <div v-if="error" role="alert" class="alert alert-error alert-soft text-sm">{{ error }}</div>

    <template v-if="done">
      <div role="status" class="alert alert-success alert-soft text-sm">Contraseña guardada. Ya puedes entrar con ella.</div>
      <button type="button" class="btn btn-primary w-full" @click="auth.logout">Iniciar sesión</button>
    </template>

    <div v-else-if="ready && !token" role="alert" class="alert alert-soft text-sm">
      El enlace está incompleto. Pide uno nuevo a quien administra el CRM.
    </div>

    <form v-else class="flex flex-col gap-3" @submit.prevent="handleSubmit">
      <fieldset class="fieldset">
        <label class="fieldset-legend" for="reset-password">Contraseña nueva</label>
        <input
          id="reset-password"
          v-model="form.password"
          type="password"
          class="input w-full"
          autocomplete="new-password"
          required
          :minlength="MIN_PASSWORD"
        >
        <p class="label">Al menos {{ MIN_PASSWORD }} caracteres.</p>
      </fieldset>
      <fieldset class="fieldset">
        <label class="fieldset-legend" for="reset-confirmation">Repite la contraseña</label>
        <input
          id="reset-confirmation"
          v-model="form.confirmation"
          type="password"
          class="input w-full"
          autocomplete="new-password"
          required
          :minlength="MIN_PASSWORD"
        >
      </fieldset>
      <button type="submit" class="btn btn-primary w-full" :disabled="submitting || !ready">
        <span v-if="submitting" class="loading loading-spinner loading-sm" />
        Guardar
      </button>
    </form>
  </div>
</template>
