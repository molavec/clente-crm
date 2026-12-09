import { Hash } from '@adonisjs/hash'
import { Scrypt } from '@adonisjs/hash/drivers/scrypt'
import { and, eq, isNull, sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { DEFAULT_STAGES } from './default-stages'
import { appSettings, pipelines, stages, users } from './schema'
import { MCP_AGENT } from './system-users'

// Script independiente de Nuxt: crea y cierra su propia conexión.
// Idempotente: se puede ejecutar varias veces sin duplicar datos.

const url = process.env.DATABASE_URL
if (!url) {
  console.error('Falta DATABASE_URL (¿existe el .env?)')
  process.exit(1)
}

const defaultUser = {
  name: process.env.DEFAULT_USER_NAME || 'Usuario Demo',
  email: process.env.DEFAULT_USER_EMAIL || 'demo@nuxtcrm.local',
  isSystem: false,
}

// Contraseña del usuario por defecto para el login. Mismo hash (scrypt) que hashPassword de nuxt-auth-utils
const defaultPassword = process.env.DEFAULT_USER_PASSWORD || ''

const client = postgres(url, { max: 1 })
const db = drizzle(client)

try {
  const existingPipeline = await db.select({ id: pipelines.id }).from(pipelines).limit(1)
  if (existingPipeline.length > 0) {
    console.log('Pipelines: ya existen; omitido.')
  } else {
    const [pipeline] = await db.insert(pipelines).values({ name: 'Pipeline principal', order: 1 }).returning({ id: pipelines.id })
    await db.insert(stages).values(DEFAULT_STAGES.map((s) => ({ ...s, pipelineId: pipeline!.id })))
    console.log(`Pipeline principal: creado con ${DEFAULT_STAGES.length} etapas.`)
  }

  // Configuración general: fila única; vacía = todos los valores por defecto
  await db.insert(appSettings).values({ id: 'global' }).onConflictDoNothing()

  for (const user of [defaultUser, MCP_AGENT]) {
    const [created] = await db
      .insert(users)
      .values(user)
      .onConflictDoNothing() // único índice: lower(email)
      .returning({ id: users.id })
    console.log(`Usuario ${user.email}: ${created ? 'creado' : 'ya existe; omitido'}.`)
  }

  // Solo si aún no tiene una: el seed no cambia contraseñas ya puestas
  if (defaultPassword) {
    const passwordHash = await new Hash(new Scrypt({})).make(defaultPassword)
    const updated = await db
      .update(users)
      .set({ passwordHash })
      .where(and(eq(sql`lower(${users.email})`, defaultUser.email.toLowerCase()), isNull(users.passwordHash)))
      .returning({ id: users.id })
    console.log(`Contraseña de ${defaultUser.email}: ${updated.length ? 'definida' : 'ya tenía una; omitido'}.`)
  }
} finally {
  await client.end()
}
