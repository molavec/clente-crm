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
  if (!name || creating.value) return
  creating.value = true
  try {
    const { token } = await connectionsApi.createKey(name)
    newKey.value = token
    keyName.value = ''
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
    message: 'El agente que la usa pierde el acceso al instante. Para volver a conectarlo tendrá que autorizarse de nuevo.',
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
        <p class="opacity-70">Úsala como <code>Authorization: Bearer …</code> en clientes que no admiten OAuth.</p>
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

      <SettingsField label="Nueva clave personal" hint="Para scripts o clientes sin OAuth. Actúa en tu nombre y no vence hasta que la revoques.">
        <form class="join w-full" @submit.prevent="handleCreateKey">
          <input v-model="keyName" class="input join-item w-full" maxlength="120" placeholder="Ej.: Script de importación" aria-label="Nombre de la clave">
          <button type="submit" class="btn btn-primary join-item" :disabled="!keyName.trim() || creating">
            <span v-if="creating" class="loading loading-spinner loading-sm" />
            Crear clave
          </button>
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
