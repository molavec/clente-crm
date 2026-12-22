<script setup lang="ts">
/**
 * Conexiones de agentes IA al MCP (grupo "Agentes IA" de la configuración): la URL del
 * servidor, las autorizaciones OAuth y las claves API personales, con revocar y crear clave.
 * Sin login, los agentes usan la clave fija MCP_API_KEY y aquí solo se explica eso.
 */

// #############
// Composables
// #############
const toast = useToast()
const { confirm } = useConfirm()
const connectionsApi = useConnections()
const { login } = useRuntimeConfig().public
const requestUrl = useRequestURL()

// #############
// Estado reactivo
// #############
const keyName = ref('')
const keyScopes = ref<KeyScope[]>([MCP_SCOPE])
const creating = ref(false)
/** Clave recién creada: se muestra completa una sola vez. */
const newKey = ref<string | null>(null)

// #############
// Carga de datos
// #############
const { data: connections, pending, refresh } = useConnectionList()

// #############
// Computed
// #############
const mcpUrl = computed(() => `${requestUrl.origin}/mcp`)
const apiUrl = computed(() => `${requestUrl.origin}/api`)

// #############
// Constantes
// #############
const SCOPE_OPTIONS: { id: KeyScope, label: string, hint: string }[] = [
  { id: MCP_SCOPE, label: 'MCP', hint: 'Agentes IA (Claude, Cursor…)' },
  { id: API_SCOPE, label: 'API REST', hint: 'n8n, Make, scripts' },
]
const SCOPE_LABELS: Record<string, string> = { mcp: 'MCP', api: 'API' }

// #############
// Funciones
// #############
const copy = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text)
    toast.success('Copiado')
  } catch {
    toast.error('No se pudo copiar; selecciónalo a mano')
  }
}

// #############
// Event handlers
// #############
const handleCreateKey = async () => {
  const name = keyName.value.trim()
  if (!name || !keyScopes.value.length || creating.value) return
  creating.value = true
  try {
    const { token } = await connectionsApi.createKey(name, keyScopes.value)
    newKey.value = token
    keyName.value = ''
    keyScopes.value = [MCP_SCOPE]
    await refresh()
  } catch (e) {
    toast.error(getErrorMessage(e, 'No se pudo crear la clave'))
  } finally {
    creating.value = false
  }
}

const handleRevoke = async (connection: ApiConnection) => {
  const ok = await confirm({
    title: `¿Revocar "${connection.name}"?`,
    message: 'Lo que la usa (agente, flujo o script) pierde el acceso al instante. Para volver a conectarlo hará falta otra clave o autorizarlo de nuevo.',
    confirmLabel: 'Revocar',
    danger: true,
  })
  if (!ok) return
  try {
    await connectionsApi.revoke(connection.id)
    toast.success(`"${connection.name}" revocada`)
    await refresh()
  } catch (e) {
    toast.error(getErrorMessage(e, 'No se pudo revocar'))
  }
}
</script>

<template>
  <SettingsSection title="Conexiones" description="Agentes y aplicaciones que pueden usar el CRM en tu nombre.">
    <SettingsField label="Servidor MCP" hint="Agrégalo en tu cliente MCP (Claude, Cursor…). Con login, el cliente abre esta app para que autorices el acceso.">
      <div class="join w-full">
        <input :value="mcpUrl" readonly class="input join-item w-full font-mono text-sm" aria-label="URL del servidor MCP">
        <button type="button" class="btn join-item" @click="copy(mcpUrl)">Copiar</button>
      </div>
      <code class="text-xs opacity-70">claude mcp add --transport http clentecrm {{ mcpUrl }}</code>
    </SettingsField>

    <SettingsField label="API REST" hint="Para n8n, Make o scripts con nodos HTTP. Envía una clave con alcance API en la cabecera Authorization: Bearer.">
      <div class="join w-full">
        <input :value="apiUrl" readonly class="input join-item w-full font-mono text-sm" aria-label="URL base de la API">
        <button type="button" class="btn join-item" @click="copy(apiUrl)">Copiar</button>
      </div>
    </SettingsField>

    <div v-if="!login.enabled" role="alert" class="alert alert-soft text-sm">
      El login está desactivado: los agentes se conectan con la clave fija <code>MCP_API_KEY</code> y sus acciones quedan a
      nombre de "Agente MCP". Activa el login (<code>NUXT_PUBLIC_LOGIN_ENABLED=true</code>) para autorizar con OAuth y crear
      claves personales.
    </div>

    <template v-else>
      <div v-if="newKey" role="alert" class="alert alert-success alert-soft flex-col items-stretch text-sm">
        <p><strong>Clave creada.</strong> Cópiala ahora: no se volverá a mostrar.</p>
        <div class="join w-full">
          <input :value="newKey" readonly class="input input-sm join-item w-full font-mono" aria-label="Clave nueva">
          <button type="button" class="btn btn-sm join-item" @click="copy(newKey)">Copiar</button>
        </div>
        <p class="opacity-70">Úsala como <code>Authorization: Bearer …</code> en clientes que no admiten OAuth, en n8n, Make o scripts.</p>
        <button type="button" class="btn btn-xs btn-ghost self-end" @click="newKey = null">Listo</button>
      </div>

      <p v-if="pending && !connections.length" class="text-sm opacity-60">Cargando conexiones…</p>
      <p v-else-if="!connections.length" class="text-sm opacity-60">Aún no hay conexiones.</p>
      <ul v-else class="list bg-base-200 rounded-box">
        <li v-for="connection in connections" :key="connection.id" class="list-row items-center">
          <div class="min-w-0">
            <p class="font-medium truncate">
              {{ connection.name }}
              <span class="badge badge-sm" :class="connection.kind === 'oauth' ? 'badge-primary badge-soft' : 'badge-ghost'">
                {{ connection.kind === 'oauth' ? 'OAuth' : 'Clave' }}
              </span>
              <span v-for="scope in connection.scopes" :key="scope" class="badge badge-sm badge-outline">{{ SCOPE_LABELS[scope] ?? scope }}</span>
            </p>
            <p class="text-xs opacity-60 truncate">
              <span class="font-mono">{{ connection.tokenPrefix }}…</span>
              · {{ connection.lastUsedAt ? `usada ${formatRelative(connection.lastUsedAt)}` : 'sin uso' }}
              · {{ connection.expiresAt ? `vence ${formatShortDate(connection.expiresAt)}` : 'no vence' }}
            </p>
          </div>
          <button type="button" class="btn btn-xs btn-ghost text-error" @click="handleRevoke(connection)">Revocar</button>
        </li>
      </ul>

      <SettingsField label="Nueva clave personal" hint="Para flujos de n8n o Make, scripts o clientes sin OAuth. Actúa en tu nombre y no vence hasta que la revoques. Crea una por integración.">
        <form class="flex w-full flex-col gap-2" @submit.prevent="handleCreateKey">
          <div class="join w-full">
            <input v-model="keyName" class="input join-item w-full" maxlength="120" placeholder="Ej.: Flujo de n8n" aria-label="Nombre de la clave">
            <button type="submit" class="btn btn-primary join-item" :disabled="!keyName.trim() || !keyScopes.length || creating">
              <span v-if="creating" class="loading loading-spinner loading-sm" />
              Crear clave
            </button>
          </div>
          <div class="flex flex-wrap gap-x-5 gap-y-1">
            <label v-for="option in SCOPE_OPTIONS" :key="option.id" class="label cursor-pointer gap-2 text-sm">
              <input v-model="keyScopes" type="checkbox" :value="option.id" class="checkbox checkbox-sm">
              <span><strong>{{ option.label }}</strong> <span class="opacity-60">· {{ option.hint }}</span></span>
            </label>
          </div>
        </form>
      </SettingsField>
    </template>
  </SettingsSection>
</template>

<style scoped>
.list-row {
  grid-template-columns: minmax(0, 1fr) auto;
}
</style>
