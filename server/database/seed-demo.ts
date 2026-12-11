import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { resetDemoData } from './demo-data'

// Carga los datos de la demo pública. BORRA todo salvo los usuarios: solo para la base de la demo.

const url = process.env.DATABASE_URL
if (!url) {
  console.error('Falta DATABASE_URL (¿existe el .env?)')
  process.exit(1)
}

const client = postgres(url, { max: 1, onnotice: () => {} })

try {
  await resetDemoData(drizzle(client), {
    name: process.env.DEFAULT_USER_NAME || 'Usuario Demo',
    email: process.env.DEFAULT_USER_EMAIL || 'demo@clentecrm.local',
  })
} finally {
  await client.end()
}
