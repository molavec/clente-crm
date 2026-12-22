// OAuth para clientes MCP: la solicitud que revisa la pantalla de consentimiento y la decisión,
// y las conexiones del usuario (autorizaciones OAuth y claves API personales).

/** Solicitud de autorización (?client_id&redirect_uri&…), validada por el servidor. */
export const useOAuthRequest = (query: Record<string, unknown>) =>
  useFetch<{ clientName: string, redirectUri: string }>('/api/oauth/authorize', { query })

/** Conexiones vigentes del usuario actual. */
export const useConnectionList = () =>
  useFetch<ApiConnection[]>('/api/me/connections', { key: 'connections', default: () => [] })

export const useOAuth = () => ({
  /** Aprobar o rechazar: devuelve la URL de vuelta al cliente. */
  decide: (body: Record<string, unknown>) =>
    $fetch<{ redirectUrl: string }>('/api/oauth/authorize', { method: 'POST', body }),
})

export const useConnections = () => ({
  /** Clave personal nueva: `token` es el texto completo (no se vuelve a mostrar). */
  createKey: (name: string, scopes: KeyScope[]) =>
    $fetch<{ token: string, connection: ApiConnection }>('/api/me/connections', { method: 'POST', body: { name, scopes } }),
  revoke: (id: string) => $fetch(`/api/me/connections/${id}`, { method: 'DELETE' }),
})
