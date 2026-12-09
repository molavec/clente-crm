<script setup lang="ts">
/**
 * Consentimiento OAuth (authorization_endpoint): un cliente MCP pide actuar en nombre
 * del usuario. Sin sesión, el middleware global manda antes al login y vuelve aquí.
 */

// #############
// Composables
// #############
definePageMeta({ layout: 'auth' })
useHead({ title: 'Autorizar acceso' })

const route = useRoute()
const oauth = useOAuth()
const { user } = useUserSession()

// #############
// Constantes
// #############
const PERMISSIONS = [
  'Ver y crear deals, contactos y empresas',
  'Leer y agregar notas',
  'Ver los pipelines y sus etapas',
]

// #############
// Estado reactivo
// #############
const deciding = ref<'approve' | 'deny' | null>(null)
const decisionError = ref<string | null>(null)

// #############
// Carga de datos
// #############
const { data: request, error } = await useOAuthRequest(route.query)

// #############
// Computed
// #############
/** A dónde vuelve el navegador (solo el host: es lo que la persona puede reconocer). */
const returnHost = computed(() => {
  try {
    return request.value ? new URL(request.value.redirectUri).host || request.value.redirectUri : ''
  } catch {
    return ''
  }
})

// #############
// Event handlers
// #############
const handleDecision = async (decision: 'approve' | 'deny') => {
  if (deciding.value) return
  deciding.value = decision
  decisionError.value = null
  try {
    const { redirectUrl } = await oauth.decide({ ...route.query, decision })
    await navigateTo(redirectUrl, { external: true })
  } catch (e) {
    decisionError.value = getErrorMessage(e, 'No se pudo completar la autorización.')
    deciding.value = null
  }
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <template v-if="error || !request">
      <h1 class="text-xl font-bold">No se puede autorizar</h1>
      <div role="alert" class="alert alert-error alert-soft text-sm">
        {{ getErrorMessage(error, 'La solicitud de acceso no es válida.') }}
      </div>
      <p class="text-sm opacity-70">Vuelve a la aplicación que te trajo aquí y conéctala de nuevo.</p>
    </template>

    <template v-else>
      <header>
        <p class="text-xs uppercase tracking-wider opacity-60">Autorizar acceso</p>
        <h1 class="text-xl font-bold"><span class="text-primary">{{ request.clientName }}</span> quiere acceder a tu CRM</h1>
      </header>

      <p v-if="user" class="text-sm">
        Actuará en tu nombre: <strong>{{ user.name }}</strong> <span class="opacity-60">({{ user.email }})</span>.
        Lo que haga quedará marcado como hecho por un agente.
      </p>

      <ul class="list bg-base-200 rounded-box text-sm">
        <li v-for="permission in PERMISSIONS" :key="permission" class="list-row py-2">✓ {{ permission }}</li>
      </ul>

      <p class="text-xs opacity-60">
        Al aprobar volverás a <span class="font-mono">{{ returnHost }}</span>. Puedes revocar el acceso cuando quieras en
        Configuración → Agentes IA (MCP).
      </p>

      <div v-if="decisionError" role="alert" class="alert alert-error alert-soft text-sm">{{ decisionError }}</div>

      <div class="flex justify-end gap-2">
        <button type="button" class="btn btn-ghost" :disabled="!!deciding" @click="handleDecision('deny')">
          <span v-if="deciding === 'deny'" class="loading loading-spinner loading-sm" />
          Rechazar
        </button>
        <button type="button" class="btn btn-primary" :disabled="!!deciding" @click="handleDecision('approve')">
          <span v-if="deciding === 'approve'" class="loading loading-spinner loading-sm" />
          Aprobar
        </button>
      </div>
    </template>
  </div>
</template>
