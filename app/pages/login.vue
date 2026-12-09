<script setup lang="ts">
// #############
// Composables
// #############
definePageMeta({ layout: 'auth' })
useHead({ title: 'Iniciar sesión' })

const route = useRoute()
const auth = useAuth()

// #############
// Estado reactivo
// #############
const form = reactive({ email: '', password: '' })
const submitting = ref(false)
// Error que trae la vuelta de Google (?error=…) o el del último intento
const error = ref(queryString(route.query.error))

// #############
// Carga de datos
// #############
const { data: options } = await useAuthOptions()

// #############
// Computed
// #############
/** Página a la que volver tras entrar (solo rutas internas). */
const redirect = computed(() => safeRedirectPath(route.query.redirect))

// #############
// Event handlers
// #############
const handleSubmit = async () => {
  if (submitting.value) return
  submitting.value = true
  error.value = null
  try {
    await auth.login(form, redirect.value)
  } catch (e) {
    error.value = getErrorMessage(e, 'No se pudo iniciar sesión.')
    submitting.value = false
  }
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <header>
      <h1 class="text-xl font-bold">Iniciar sesión</h1>
      <p class="text-sm opacity-70">Entra para ver tus pipelines, contactos y empresas.</p>
    </header>

    <div v-if="error" role="alert" class="alert alert-error alert-soft text-sm">{{ error }}</div>

    <template v-if="options.google">
      <button type="button" class="btn w-full" @click="auth.loginWithGoogle(redirect)">
        <IconGoogle class="text-[1.1rem]" /> Continuar con Google
      </button>
      <div class="divider my-0 text-xs opacity-60">o con tu email</div>
    </template>

    <form class="flex flex-col gap-3" @submit.prevent="handleSubmit">
      <fieldset class="fieldset">
        <label class="fieldset-legend" for="login-email">Email</label>
        <input id="login-email" v-model="form.email" type="email" class="input w-full" autocomplete="email" required autofocus>
      </fieldset>
      <fieldset class="fieldset">
        <label class="fieldset-legend" for="login-password">Contraseña</label>
        <input id="login-password" v-model="form.password" type="password" class="input w-full" autocomplete="current-password" required>
      </fieldset>
      <button type="submit" class="btn btn-primary w-full" :disabled="submitting">
        <span v-if="submitting" class="loading loading-spinner loading-sm" />
        Entrar
      </button>
    </form>

    <p v-if="options.signup" class="text-sm text-center">
      ¿No tienes cuenta?
      <NuxtLink :to="{ path: '/signup', query: route.query.redirect ? { redirect } : {} }" class="link link-primary">Regístrate</NuxtLink>
    </p>
  </div>
</template>
