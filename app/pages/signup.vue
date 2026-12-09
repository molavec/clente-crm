<script setup lang="ts">
// #############
// Composables
// #############
definePageMeta({ layout: 'auth' })
useHead({ title: 'Crear cuenta' })

const route = useRoute()
const auth = useAuth()

// #############
// Constantes
// #############
const MIN_PASSWORD = 10

// #############
// Estado reactivo
// #############
const form = reactive({ name: '', email: '', password: '' })
const submitting = ref(false)
const error = ref<string | null>(null)

// #############
// Carga de datos
// #############
const { data: options } = await useAuthOptions()

// #############
// Computed
// #############
const redirect = computed(() => safeRedirectPath(route.query.redirect))

// #############
// Event handlers
// #############
const handleSubmit = async () => {
  if (submitting.value) return
  submitting.value = true
  error.value = null
  try {
    await auth.signup(form, redirect.value)
  } catch (e) {
    error.value = getErrorMessage(e, 'No se pudo crear la cuenta.')
    submitting.value = false
  }
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <header>
      <h1 class="text-xl font-bold">Crear cuenta</h1>
      <p class="text-sm opacity-70">Solo para emails habilitados por tu organización.</p>
    </header>

    <div v-if="!options.signup" role="alert" class="alert alert-soft text-sm">
      El registro no está abierto. Pide a un administrador que te cree una cuenta.
    </div>

    <template v-else>
      <div v-if="error" role="alert" class="alert alert-error alert-soft text-sm">{{ error }}</div>

      <template v-if="options.google">
        <button type="button" class="btn w-full" @click="auth.loginWithGoogle(redirect)">
          <IconGoogle class="text-[1.1rem]" /> Continuar con Google
        </button>
        <div class="divider my-0 text-xs opacity-60">o con tu email</div>
      </template>

      <form class="flex flex-col gap-3" @submit.prevent="handleSubmit">
        <fieldset class="fieldset">
          <label class="fieldset-legend" for="signup-name">Nombre</label>
          <input id="signup-name" v-model="form.name" class="input w-full" autocomplete="name" required maxlength="120" autofocus>
        </fieldset>
        <fieldset class="fieldset">
          <label class="fieldset-legend" for="signup-email">Email</label>
          <input id="signup-email" v-model="form.email" type="email" class="input w-full" autocomplete="email" required>
        </fieldset>
        <fieldset class="fieldset">
          <label class="fieldset-legend" for="signup-password">Contraseña</label>
          <input
            id="signup-password"
            v-model="form.password"
            type="password"
            class="input w-full"
            autocomplete="new-password"
            required
            :minlength="MIN_PASSWORD"
          >
          <p class="label">Al menos {{ MIN_PASSWORD }} caracteres.</p>
        </fieldset>
        <button type="submit" class="btn btn-primary w-full" :disabled="submitting">
          <span v-if="submitting" class="loading loading-spinner loading-sm" />
          Crear cuenta
        </button>
      </form>
    </template>

    <p class="text-sm text-center">
      ¿Ya tienes cuenta?
      <NuxtLink :to="{ path: '/login', query: route.query.redirect ? { redirect } : {} }" class="link link-primary">Inicia sesión</NuxtLink>
    </p>
  </div>
</template>
