import { createHash, randomBytes } from 'node:crypto'
import { eq, sql } from 'drizzle-orm'
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js'
import { users } from './schema'

// Enlace de restablecimiento de contraseña. Lo crea el comando reset-password.ts y lo consume
// resetPassword (server/utils/auth.service.ts).
// Módulo sin auto-imports de Nuxt: el comando corre fuera de Nitro.

export const RESET_TOKEN_HOURS = 24

export const hashResetToken = (token: string) => createHash('sha256').update(token).digest('hex')

/** Genera un token de un solo uso para esa cuenta; anula el anterior. */
export const createResetToken = async (db: PostgresJsDatabase<any>, email: string) => {
  const [user] = await db
    .select({ id: users.id, email: users.email, isSystem: users.isSystem, disabledAt: users.disabledAt })
    .from(users)
    .where(eq(sql`lower(${users.email})`, email.trim().toLowerCase()))

  if (!user) throw new Error(`No existe una cuenta con el email ${email}.`)
  if (user.isSystem) throw new Error('Es una cuenta de sistema: no inicia sesión.')
  if (user.disabledAt) throw new Error('La cuenta está desactivada: reactívala antes.')

  const token = randomBytes(32).toString('base64url')
  const expiresAt = new Date(Date.now() + RESET_TOKEN_HOURS * 60 * 60 * 1000)
  await db
    .update(users)
    .set({ resetTokenHash: hashResetToken(token), resetTokenExpiresAt: expiresAt })
    .where(eq(users.id, user.id))

  return { token, expiresAt, email: user.email }
}
