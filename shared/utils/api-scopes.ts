/**
 * Alcances de las claves y tokens Bearer. Se guardan juntos en `api_tokens.scope`, separados por espacio
 * (como en OAuth): "mcp", "api" o "mcp api".
 * - mcp: el servidor MCP (/mcp), para agentes IA.
 * - api: la API REST (/api/**), para n8n, Make y scripts.
 */
export const MCP_SCOPE = 'mcp'
export const API_SCOPE = 'api'
export const KEY_SCOPES = [MCP_SCOPE, API_SCOPE] as const
export type KeyScope = typeof KEY_SCOPES[number]

export const parseScopes = (scope: string) => scope.split(' ').filter(Boolean)
export const hasScope = (scope: string, required: KeyScope) => parseScopes(scope).includes(required)
