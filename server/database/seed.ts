import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { ensureDefaults } from './bootstrap'

// Script independiente de Nuxt: crea y cierra su propia conexión.
// Idempotente: se puede ejecutar varias veces sin duplicar datos.

const url = process.env.DATABASE_URL
if (!url) {
  console.error('Falta DATABASE_URL (¿existe el .env?)')
  process.exit(1)
}

const client = postgres(url, { max: 1 })

try {
  await ensureDefaults(drizzle(client), {
    name: process.env.DEFAULT_USER_NAME || 'Usuario Demo',
    email: process.env.DEFAULT_USER_EMAIL || 'demo@clentecrm.local',
    password: process.env.DEFAULT_USER_PASSWORD || '',
  })
} finally {
  await client.end()
}
