import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { stages } from './schema'

// Script independiente de Nuxt: crea y cierra su propia conexión.
// Idempotente: solo inserta las etapas si la tabla está vacía.

const DEFAULT_STAGES = [
  { name: 'Nuevo Lead', color: 'badge-info', order: 1 },
  { name: 'Contactado', color: 'badge-primary', order: 2 },
  { name: 'Propuesta Enviada', color: 'badge-warning', order: 3 },
  { name: 'Ganado', color: 'badge-success', order: 4 },
  { name: 'Perdido', color: 'badge-error', order: 5 },
]

const url = process.env.DATABASE_URL
if (!url) {
  console.error('Falta DATABASE_URL (¿existe el .env?)')
  process.exit(1)
}

const client = postgres(url, { max: 1 })
const db = drizzle(client)

try {
  const existing = await db.select({ id: stages.id }).from(stages).limit(1)
  if (existing.length > 0) {
    console.log('Las etapas ya existen; seed omitido.')
  } else {
    await db.insert(stages).values(DEFAULT_STAGES)
    console.log(`Insertadas ${DEFAULT_STAGES.length} etapas.`)
  }
} finally {
  await client.end()
}
