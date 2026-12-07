import { eq, sql } from 'drizzle-orm'
import { users } from '../database/schema'

// Debe coincidir con el usuario de sistema que crea server/database/seed.ts
export const MCP_AGENT_EMAIL = 'mcp-agent@system.local'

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

/**
 * Usuario que realiza la acción. Mientras no haya login es el usuario por
 * defecto (DEFAULT_USER_EMAIL). Es el ÚNICO punto a cambiar al agregar
 * autenticación: el resto del código no debe buscar usuarios por su cuenta.
 */
export function getCurrentUser() {
  return findUserByEmail(useRuntimeConfig().defaultUserEmail)
}

/** Usuario de sistema con el que firman las acciones de agentes MCP. */
export function getMcpAgentUser() {
  return findUserByEmail(MCP_AGENT_EMAIL)
}
