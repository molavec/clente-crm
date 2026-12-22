// Servidor OAuth 2.1 para clientes MCP (agentes, Claude, editores) y claves API personales.
// Registro dinámico (RFC 7591), código de autorización con PKCE S256, refresh tokens rotativos,
// indicador de recurso (RFC 8707). Tokens, códigos y secretos se guardan solo como hash sha256.
// Basado en el de teamspaces, con estas diferencias: hashes en vez de texto plano, canje atómico
// del código, secretos comparados en tiempo constante, redirect_uri obligatorio y refresh tokens.
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import type { H3Event } from 'h3'
import { and, desc, eq, gt, isNull, or, sql } from 'drizzle-orm'
import type { ApiConnection } from '../../shared/types/auth'
import { MCP_SCOPE, hasScope, parseScopes, type KeyScope } from '../../shared/utils/api-scopes'
import { apiTokens, oauthClients, oauthCodes, users } from '../database/schema'

const CODE_TTL_MS = 10 * 60 * 1000
const ACCESS_TTL_S = 60 * 60 * 24 // 1 día
const REFRESH_TTL_S = 60 * 60 * 24 * 90 // 90 días

/** Prefijos para reconocer cada cosa a simple vista (y en un escáner de secretos). */
const PREFIX = { client: 'nxc_client_', secret: 'nxc_secret_', code: 'nxc_code_', access: 'nxc_at_', refresh: 'nxc_rt_', key: 'nxc_key_' }

/** Caracteres del token que se guardan para reconocerlo en la lista ("nxc_key_1a2b…"). */
const VISIBLE_PREFIX_LENGTH = 12

export type OAuthClient = typeof oauthClients.$inferSelect
export type ClientAuthMethod = OAuthClient['tokenEndpointAuthMethod']

/** Error con el formato de OAuth ({ error, error_description }); los handlers lo responden tal cual. */
export class OAuthError extends Error {
  constructor(readonly status: number, readonly code: string, description: string) {
    super(description)
  }

  toJSON() {
    return { error: this.code, error_description: this.message }
  }
}

// ─── Utilidades ─────────────────────────────────────────────────────────────

export const hashToken = (value: string) => createHash('sha256').update(value).digest('hex')

const randomToken = (prefix: string) => `${prefix}${randomBytes(32).toString('base64url')}`

/** Compara en tiempo constante para no filtrar secretos por diferencias de tiempo. */
export const safeEqual = (a: string, b: string) => {
  const bufA = Buffer.from(a)
  const bufB = Buffer.from(b)
  return bufA.length === bufB.length && timingSafeEqual(bufA, bufB)
}

/** Origen público (respeta x-forwarded-* detrás de un proxy). Igual en metadatos, recurso y WWW-Authenticate. */
export const getPublicOrigin = (event: H3Event) => {
  const first = (value: string | undefined) => value?.split(',')[0]?.trim()
  const proto = first(getHeader(event, 'x-forwarded-proto'))
  const host = first(getHeader(event, 'x-forwarded-host'))
  const url = getRequestURL(event)
  return `${proto ?? url.protocol.replace(':', '')}://${host ?? url.host}`
}

/** URL del recurso protegido: el endpoint MCP. */
export const getMcpResourceUrl = (event: H3Event) => `${getPublicOrigin(event)}/mcp`

const withoutTrailingSlash = (url: string) => url.replace(/\/+$/, '')

/** RFC 8707: si el cliente indica el recurso, debe ser este MCP. */
const assertResource = (event: H3Event, resource: string | null | undefined) => {
  if (resource && withoutTrailingSlash(resource) !== withoutTrailingSlash(getMcpResourceUrl(event))) {
    throw new OAuthError(400, 'invalid_target', 'El recurso pedido no es este servidor MCP.')
  }
}

export const computeS256Challenge = (verifier: string) => createHash('sha256').update(verifier, 'ascii').digest('base64url')

export const verifyPkce = (verifier: string, challenge: string) => safeEqual(computeS256Challenge(verifier), challenge)

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]'])
const FORBIDDEN_SCHEMES = new Set(['javascript:', 'data:', 'file:', 'vbscript:'])

/** URI de vuelta aceptable al registrar: https, http solo en loopback, o esquema propio de una app (cursor://…). */
export const isValidRedirectUri = (value: string) => {
  try {
    const url = new URL(value)
    if (FORBIDDEN_SCHEMES.has(url.protocol) || url.hash) return false
    return url.protocol !== 'http:' || LOOPBACK_HOSTS.has(url.hostname)
  } catch {
    return false
  }
}

/** Coincidencia exacta; en loopback el puerto puede variar (RFC 8252 §7.3). */
export const isRedirectUriAllowed = (requested: string, registered: string[]) => {
  if (registered.includes(requested)) return true
  try {
    const req = new URL(requested)
    if (req.protocol !== 'http:' || !LOOPBACK_HOSTS.has(req.hostname)) return false
    return registered.some((uri) => {
      const reg = new URL(uri)
      return reg.protocol === 'http:' && reg.hostname === req.hostname && reg.pathname === req.pathname && reg.search === req.search
    })
  } catch {
    return false
  }
}

/** Responde un OAuthError con el formato de OAuth ({ error, error_description }) y su código HTTP. */
export const withOAuthErrors = async <T>(event: H3Event, run: () => Promise<T>) => {
  try {
    return await run()
  } catch (error) {
    if (!(error instanceof OAuthError)) throw error
    setResponseStatus(event, error.status)
    return error.toJSON()
  }
}

/** Para la pantalla de consentimiento: un OAuthError pasa a error HTTP con el mensaje legible. */
export const withReadableErrors = async <T>(run: () => Promise<T>) => {
  try {
    return await run()
  } catch (error) {
    if (error instanceof OAuthError) throw createError({ statusCode: error.status, statusMessage: error.message })
    throw error
  }
}

// ─── Metadatos (.well-known) ────────────────────────────────────────────────

/** RFC 8414: dónde autorizar, canjear y registrarse. */
export const getAuthorizationServerMetadata = (event: H3Event) => {
  const origin = getPublicOrigin(event)
  return {
    issuer: origin,
    authorization_endpoint: `${origin}/oauth/authorize`,
    token_endpoint: `${origin}/api/oauth/token`,
    registration_endpoint: `${origin}/api/oauth/register`,
    scopes_supported: [MCP_SCOPE],
    response_types_supported: ['code'],
    response_modes_supported: ['query'],
    grant_types_supported: ['authorization_code', 'refresh_token'],
    token_endpoint_auth_methods_supported: ['none', 'client_secret_post', 'client_secret_basic'],
    code_challenge_methods_supported: ['S256'],
  }
}

/** RFC 9728: el MCP es un recurso protegido por este mismo servidor. */
export const getProtectedResourceMetadata = (event: H3Event) => ({
  resource: getMcpResourceUrl(event),
  authorization_servers: [getPublicOrigin(event)],
  bearer_methods_supported: ['header'],
  scopes_supported: [MCP_SCOPE],
  resource_name: 'clentecrm MCP',
})

// ─── Clientes ───────────────────────────────────────────────────────────────

export async function registerClient(input: OAuthRegisterInput) {
  const authMethod = input.token_endpoint_auth_method ?? 'none'
  const clientId = randomToken(PREFIX.client)
  const clientSecret = authMethod === 'none' ? null : randomToken(PREFIX.secret)
  const [client] = await useDb()
    .insert(oauthClients)
    .values({
      clientId,
      clientSecretHash: clientSecret ? hashToken(clientSecret) : null,
      clientName: input.client_name || 'Cliente MCP',
      redirectUris: input.redirect_uris,
      tokenEndpointAuthMethod: authMethod,
    })
    .returning()

  return {
    client_id: clientId,
    ...(clientSecret ? { client_secret: clientSecret, client_secret_expires_at: 0 } : {}),
    client_id_issued_at: Math.floor(client!.createdAt.getTime() / 1000),
    client_name: client!.clientName,
    redirect_uris: client!.redirectUris,
    grant_types: ['authorization_code', 'refresh_token'],
    response_types: ['code'],
    token_endpoint_auth_method: authMethod,
    scope: MCP_SCOPE,
  }
}

async function findClient(clientId: string) {
  const [client] = await useDb().select().from(oauthClients).where(eq(oauthClients.clientId, clientId))
  return client ?? null
}

/** Cliente que llama al endpoint de tokens: existe y, si es confidencial, su secreto coincide. */
async function authenticateClient(clientId: string | undefined, clientSecret: string | undefined) {
  const client = clientId ? await findClient(clientId) : null
  if (!client) throw new OAuthError(401, 'invalid_client', 'Cliente desconocido.')
  if (client.tokenEndpointAuthMethod !== 'none') {
    if (!clientSecret || !client.clientSecretHash || !safeEqual(hashToken(clientSecret), client.clientSecretHash)) {
      throw new OAuthError(401, 'invalid_client', 'Credenciales del cliente inválidas.')
    }
  }
  return client
}

// ─── Autorización ───────────────────────────────────────────────────────────

/**
 * Valida una solicitud de autorización (la pantalla de consentimiento la muestra antes de aprobar).
 * Si el cliente o la URI de vuelta no son válidos, el error se muestra en pantalla: nunca se
 * redirige a una URI sin validar.
 */
export async function validateAuthorizeRequest(event: H3Event, query: OAuthAuthorizeQuery) {
  const client = await findClient(query.client_id)
  if (!client) throw new OAuthError(400, 'invalid_client', 'La aplicación que pide acceso no está registrada.')
  if (!isRedirectUriAllowed(query.redirect_uri, client.redirectUris)) {
    throw new OAuthError(400, 'invalid_request', 'La dirección de vuelta no coincide con la registrada por la aplicación.')
  }
  if (query.scope && !query.scope.split(' ').every((s) => s === MCP_SCOPE)) {
    throw new OAuthError(400, 'invalid_scope', `Solo se puede pedir el permiso "${MCP_SCOPE}".`)
  }
  assertResource(event, query.resource)
  return client
}

/** URL de vuelta al cliente con los parámetros dados (más `state` si vino). */
const callbackUrl = (redirectUri: string, params: Record<string, string>, state?: string) => {
  const url = new URL(redirectUri)
  for (const [key, value] of Object.entries({ ...params, ...(state ? { state } : {}) })) url.searchParams.set(key, value)
  return url.toString()
}

/** Aprobar o rechazar: devuelve la URL a la que vuelve el navegador (con el código o con access_denied). */
export async function decideAuthorization(event: H3Event, userId: string, input: OAuthDecisionInput) {
  const client = await validateAuthorizeRequest(event, input)
  if (input.decision === 'deny') {
    return callbackUrl(input.redirect_uri, { error: 'access_denied', error_description: 'El usuario rechazó el acceso.' }, input.state)
  }

  const code = randomToken(PREFIX.code)
  await useDb().insert(oauthCodes).values({
    codeHash: hashToken(code),
    clientId: client.id,
    userId,
    redirectUri: input.redirect_uri,
    codeChallenge: input.code_challenge,
    scope: MCP_SCOPE,
    resource: input.resource ?? null,
    expiresAt: new Date(Date.now() + CODE_TTL_MS),
  })
  return callbackUrl(input.redirect_uri, { code }, input.state)
}

// ─── Tokens ─────────────────────────────────────────────────────────────────

/** Respuesta del endpoint de tokens (RFC 6749 §5.1). */
const tokenResponse = (accessToken: string, refreshToken: string) => ({
  access_token: accessToken,
  token_type: 'Bearer',
  expires_in: ACCESS_TTL_S,
  refresh_token: refreshToken,
  scope: MCP_SCOPE,
})

const newTokenPair = () => {
  const accessToken = randomToken(PREFIX.access)
  const refreshToken = randomToken(PREFIX.refresh)
  const now = Date.now()
  return {
    accessToken,
    refreshToken,
    values: {
      tokenHash: hashToken(accessToken),
      tokenPrefix: accessToken.slice(0, VISIBLE_PREFIX_LENGTH),
      refreshTokenHash: hashToken(refreshToken),
      expiresAt: new Date(now + ACCESS_TTL_S * 1000),
      refreshExpiresAt: new Date(now + REFRESH_TTL_S * 1000),
    },
  }
}

/** ¿Sigue activo el usuario? (un usuario desactivado no recibe tokens nuevos). */
async function assertActiveUser(userId: string) {
  const [user] = await useDb().select({ id: users.id }).from(users).where(and(eq(users.id, userId), isNull(users.disabledAt)))
  if (!user) throw new OAuthError(400, 'invalid_grant', 'El usuario ya no tiene acceso.')
}

/**
 * Canje del código (grant authorization_code). El código se marca usado en el mismo UPDATE
 * que lo busca: dos canjes simultáneos no pueden obtener tokens con el mismo código.
 */
export async function exchangeAuthorizationCode(event: H3Event, input: OAuthTokenInput, clientSecret: string | undefined) {
  if (!input.code || !input.redirect_uri || !input.code_verifier) {
    throw new OAuthError(400, 'invalid_request', 'Faltan code, redirect_uri o code_verifier.')
  }
  const client = await authenticateClient(input.client_id, clientSecret)
  assertResource(event, input.resource)

  const db = useDb()
  const [code] = await db
    .update(oauthCodes)
    .set({ usedAt: new Date() })
    .where(and(eq(oauthCodes.codeHash, hashToken(input.code)), isNull(oauthCodes.usedAt), gt(oauthCodes.expiresAt, new Date())))
    .returning()

  if (!code || code.clientId !== client.id || code.redirectUri !== input.redirect_uri || !verifyPkce(input.code_verifier, code.codeChallenge)) {
    throw new OAuthError(400, 'invalid_grant', 'El código no es válido, ya se usó o venció.')
  }
  await assertActiveUser(code.userId)

  const pair = newTokenPair()
  await db.insert(apiTokens).values({ ...pair.values, userId: code.userId, name: client.clientName, clientId: client.id, scope: code.scope })
  return tokenResponse(pair.accessToken, pair.refreshToken)
}

/** Refresh token rotativo: la misma conexión recibe un par nuevo y el anterior deja de valer. */
export async function refreshAccessToken(input: OAuthTokenInput, clientSecret: string | undefined) {
  if (!input.refresh_token) throw new OAuthError(400, 'invalid_request', 'Falta refresh_token.')
  const client = await authenticateClient(input.client_id, clientSecret)

  const pair = newTokenPair()
  const [token] = await useDb()
    .update(apiTokens)
    .set(pair.values)
    .where(and(
      eq(apiTokens.refreshTokenHash, hashToken(input.refresh_token)),
      eq(apiTokens.clientId, client.id),
      isNull(apiTokens.revokedAt),
      gt(apiTokens.refreshExpiresAt, new Date()),
    ))
    .returning({ userId: apiTokens.userId })

  if (!token) throw new OAuthError(400, 'invalid_grant', 'El refresh token no es válido, se revocó o venció.')
  await assertActiveUser(token.userId)
  return tokenResponse(pair.accessToken, pair.refreshToken)
}

// ─── Bearer del MCP y claves personales ─────────────────────────────────────

/**
 * Persona dueña de un token Bearer vigente (no revocado, no vencido, usuario activo) y con el alcance
 * pedido (mcp o api); null si no.
 */
export async function resolveBearer(token: string, scope: KeyScope) {
  const db = useDb()
  const [row] = await db
    .select({ tokenId: apiTokens.id, scope: apiTokens.scope, user: users })
    .from(apiTokens)
    .innerJoin(users, eq(apiTokens.userId, users.id))
    .where(and(
      eq(apiTokens.tokenHash, hashToken(token)),
      isNull(apiTokens.revokedAt),
      or(isNull(apiTokens.expiresAt), gt(apiTokens.expiresAt, new Date())),
      isNull(users.disabledAt),
      eq(users.isSystem, false),
    ))
  if (!row || !hasScope(row.scope, scope)) return null

  // Sin esperar: no frena la petición
  db.update(apiTokens).set({ lastUsedAt: new Date() }).where(eq(apiTokens.id, row.tokenId))
    .catch((error) => console.error('No se pudo anotar el uso del token', error))
  return row.user
}

/** Clave personal (Configuración → Conexiones): no vence; el texto completo se muestra una sola vez. */
export async function createApiKey(userId: string, name: string, scopes: readonly KeyScope[] = [MCP_SCOPE]) {
  const token = randomToken(PREFIX.key)
  const [row] = await useDb()
    .insert(apiTokens)
    .values({ userId, name, tokenHash: hashToken(token), tokenPrefix: token.slice(0, VISIBLE_PREFIX_LENGTH), scope: scopes.join(' ') })
    .returning()
  return { token, connection: toConnection(row!) }
}

const toConnection = (row: typeof apiTokens.$inferSelect): ApiConnection => ({
  id: row.id,
  name: row.name,
  kind: row.clientId ? 'oauth' : 'key',
  scopes: parseScopes(row.scope),
  tokenPrefix: row.tokenPrefix,
  createdAt: row.createdAt.toISOString(),
  lastUsedAt: row.lastUsedAt?.toISOString() ?? null,
  // OAuth: la conexión dura mientras se pueda renovar
  expiresAt: (row.clientId ? row.refreshExpiresAt : row.expiresAt)?.toISOString() ?? null,
})

/** Conexiones vigentes del usuario: las de OAuth (renovables) y sus claves personales. */
export async function listConnections(userId: string) {
  const now = new Date()
  const rows = await useDb()
    .select()
    .from(apiTokens)
    .where(and(
      eq(apiTokens.userId, userId),
      isNull(apiTokens.revokedAt),
      or(
        and(isNull(apiTokens.clientId), or(isNull(apiTokens.expiresAt), gt(apiTokens.expiresAt, now))),
        gt(apiTokens.refreshExpiresAt, now),
      ),
    ))
    .orderBy(desc(sql`coalesce(${apiTokens.lastUsedAt}, ${apiTokens.createdAt})`))
  return rows.map(toConnection)
}

/** Revoca una conexión propia: su token y su refresh token dejan de valer al instante. */
export async function revokeConnection(userId: string, id: string) {
  const [row] = await useDb()
    .update(apiTokens)
    .set({ revokedAt: new Date() })
    .where(and(eq(apiTokens.id, id), eq(apiTokens.userId, userId), isNull(apiTokens.revokedAt)))
    .returning({ id: apiTokens.id })
  if (!row) throw createError({ statusCode: 404, statusMessage: `No existe la conexión: ${id}` })
}
