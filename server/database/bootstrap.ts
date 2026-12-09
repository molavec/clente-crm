import { Hash } from '@adonisjs/hash'
import { Scrypt } from '@adonisjs/hash/drivers/scrypt'
import { and, eq, isNull, sql } from 'drizzle-orm'
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js'
import { DEFAULT_STAGES } from './default-stages'
import { appSettings, pipelines, stages, users } from './schema'
import { MCP_AGENT } from './system-users'

// Datos iniciales idempotentes: se puede ejecutar varias veces sin duplicar.
// Lo usan el script `pnpm db:seed` y el arranque del servidor (server/plugins/bootstrap.ts).
// Módulo sin auto-imports de Nuxt: el script corre fuera de Nitro.

export interface DefaultUserOptions {
  name: string
  email: string
  /** Contraseña para el login. Solo se pone si el usuario aún no tiene una. */
  password?: string
}

export const ensureDefaults = async (db: PostgresJsDatabase<any>, defaultUser: DefaultUserOptions, log = console.log) => {
  const existingPipeline = await db.select({ id: pipelines.id }).from(pipelines).limit(1)
  if (existingPipeline.length > 0) {
    log('Pipelines: ya existen; omitido.')
  } else {
    const [pipeline] = await db.insert(pipelines).values({ name: 'Pipeline principal', order: 1 }).returning({ id: pipelines.id })
    await db.insert(stages).values(DEFAULT_STAGES.map((s) => ({ ...s, pipelineId: pipeline!.id })))
    log(`Pipeline principal: creado con ${DEFAULT_STAGES.length} etapas.`)
  }

  // Configuración general: fila única; vacía = todos los valores por defecto
  await db.insert(appSettings).values({ id: 'global' }).onConflictDoNothing()

  const user = { name: defaultUser.name, email: defaultUser.email, isSystem: false }
  for (const u of [user, MCP_AGENT]) {
    const [created] = await db
      .insert(users)
      .values(u)
      .onConflictDoNothing() // único índice: lower(email)
      .returning({ id: users.id })
    log(`Usuario ${u.email}: ${created ? 'creado' : 'ya existe; omitido'}.`)
  }

  // Solo si aún no tiene una: no cambia contraseñas ya puestas.
  // Mismo hash (scrypt) que hashPassword de nuxt-auth-utils.
  if (defaultUser.password) {
    const passwordHash = await new Hash(new Scrypt({})).make(defaultUser.password)
    const updated = await db
      .update(users)
      .set({ passwordHash })
      .where(and(eq(sql`lower(${users.email})`, user.email.toLowerCase()), isNull(users.passwordHash)))
      .returning({ id: users.id })
    log(`Contraseña de ${user.email}: ${updated.length ? 'definida' : 'ya tenía una; omitido'}.`)
  }
}
