import type { H3Event } from 'h3'
import { and, eq, isNull, sql } from 'drizzle-orm'
import { users } from '../database/schema'
import { MCP_AGENT } from '../database/system-users'

export type UserRow = typeof users.$inferSelect

declare module 'h3' {
  interface H3EventContext {
    /** Usuario de la petición, resuelto una vez por getCurrentUser. */
    currentUser?: UserRow
    /** Dueño del token Bearer de /mcp (OAuth o clave personal); lo pone server/mcp/index.ts. */
    mcpUser?: UserRow
  }
}

/** ¿Está activo el login? (NUXT_PUBLIC_LOGIN_ENABLED). Sin él, la app es de un solo usuario. */
export const isAuthEnabled = () => useRuntimeConfig().public.login.enabled === true

async function findUserByEmail(email: string) {
  const [user] = await useDb()
    .select()
    .from(users)
    .where(eq(sql`lower(${users.email})`, email.toLowerCase()))
  if (!user) {
    throw createError({
      statusCode: 500,
      statusMessage: `No existe el usuario ${email}. Ejecuta \`pnpm db:seed\`.`,
    })
  }
  return user
}

/** Persona activa (no de sistema ni desactivada) por id; null si no existe. */
async function findActiveUserById(id: string) {
  const [user] = await useDb()
    .select()
    .from(users)
    .where(and(eq(users.id, id), eq(users.isSystem, false), isNull(users.disabledAt)))
  return user ?? null
}

/**
 * Usuario de la sesión; null si ya no vale: no existe, está desactivado o cambió su
 * contraseña después de abrirla. Fuera de getCurrentUser solo lo usa el plugin de sesión.
 */
export async function findSessionUser(session: { user?: { id?: string }, loggedInAt?: number }) {
  const user = session.user?.id ? await findActiveUserById(session.user.id) : null
  const isStale = !!user?.passwordChangedAt && (session.loggedInAt ?? 0) < user.passwordChangedAt.getTime()
  return isStale ? null : user
}

/**
 * Usuario que realiza la acción. Es el ÚNICO punto que resuelve al usuario de una
 * petición: el resto del código no debe buscar usuarios por su cuenta.
 * - Sin login: el usuario por defecto (DEFAULT_USER_EMAIL).
 * - Con login: el de la sesión, si sigue existiendo, no está desactivado y no cambió su contraseña después.
 *   Sin sesión vale un Bearer con alcance "api" (clave personal), salvo en SESSION_ONLY_API. Si no hay ninguno, 401
 *   (y se borra la sesión, así el cliente vuelve al login).
 * Se resuelve una vez por petición (event.context.currentUser).
 */
export async function getCurrentUser(event: H3Event) {
  if (event.context.currentUser) return event.context.currentUser
  if (!isAuthEnabled()) {
    event.context.currentUser = await findUserByEmail(useRuntimeConfig().defaultUserEmail)
    return event.context.currentUser
  }

  const session = await getUserSession(event)
  const user = await findSessionUser(session)
  if (!user) {
    // Sin sesión válida: clave personal con alcance "api" (n8n, Make, scripts), salvo en rutas solo de sesión
    const token = getHeader(event, 'authorization')?.match(/^Bearer\s+(.+)$/i)?.[1]?.trim()
    if (token && !isSessionOnlyPath(event.path)) {
      const bearerUser = await resolveBearer(token, API_SCOPE)
      if (bearerUser) {
        event.context.currentUser = bearerUser
        return bearerUser
      }
    }

    if (session.user) await clearUserSession(event)
    throw createError({ statusCode: 401, statusMessage: 'Inicia sesión para continuar.' })
  }
  event.context.currentUser = user
  return user
}

/** Usuario de sistema con el que firman las acciones de agentes MCP sin dueño (clave fija MCP_API_KEY). */
export function getMcpAgentUser() {
  return findUserByEmail(MCP_AGENT.email)
}

/**
 * Quién actúa en una herramienta MCP: la persona dueña del token (autorizado por OAuth o
 * clave personal) o, con la clave fija MCP_API_KEY, el usuario de sistema "Agente MCP".
 * Lee el evento con useEvent() (nitro.experimental.asyncContext).
 */
export async function getMcpUser() {
  return useEvent().context.mcpUser ?? getMcpAgentUser()
}
