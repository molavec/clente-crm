import { resolve } from 'node:path'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { ensureDefaults } from './bootstrap'

// Migraciones en el build de Vercel (script `vercel-build`, docs: Despliegue → Vercel + Supabase).
// Aplica las migraciones pendientes y crea los datos iniciales (idempotente) antes de `nuxt build`.
// Usa MIGRATION_DATABASE_URL: conexión directa o session pooler, nunca el transaction pooler.
// Sin esa variable no hace nada (p. ej. la demo, que migra a mano). En Vercel solo corre en Production,
// para que los deploys de Preview no cambien la base de producción.

const url = process.env.MIGRATION_DATABASE_URL
const vercelEnv = process.env.VERCEL_ENV

if (!url) {
  console.log('[deploy-migrate] Sin MIGRATION_DATABASE_URL: migraciones omitidas.')
  process.exit(0)
}
if (vercelEnv && vercelEnv !== 'production') {
  console.log(`[deploy-migrate] Entorno ${vercelEnv}: migraciones omitidas (solo en production).`)
  process.exit(0)
}

const client = postgres(url, { max: 1, onnotice: () => {} })

try {
  const db = drizzle(client)
  await migrate(db, { migrationsFolder: resolve('server/database/migrations') })
  console.log('[deploy-migrate] Migraciones aplicadas.')
  await ensureDefaults(db, {
    name: process.env.DEFAULT_USER_NAME || 'Usuario Demo',
    email: process.env.DEFAULT_USER_EMAIL || 'demo@clentecrm.local',
    password: process.env.DEFAULT_USER_PASSWORD || '',
  }, (msg) => console.log(`[deploy-migrate] ${msg}`))
} finally {
  await client.end()
}
