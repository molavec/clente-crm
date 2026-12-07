import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { stages, users } from './schema'

// Script independiente de Nuxt: crea y cierra su propia conexión.
// Idempotente: se puede ejecutar varias veces sin duplicar datos.

const DEFAULT_STAGES = [
  { name: 'Nuevo Lead', color: 'badge-info', order: 1 },
  { name: 'Contactado', color: 'badge-primary', order: 2 },
  { name: 'Propuesta Enviada', color: 'badge-warning', order: 3 },
  { name: 'Ganado', color: 'badge-success', order: 4 },
  { name: 'Perdido', color: 'badge-error', order: 5 },
]

// Debe coincidir con MCP_AGENT_EMAIL de server/utils/users.ts
const MCP_AGENT = { name: 'Agente MCP', email: 'mcp-agent@system.local', isSystem: true }

const url = process.env.DATABASE_URL
if (!url) {
  console.error('Falta DATABASE_URL (¿existe el .env?)')
  process.exit(1)
}

const defaultUser = {
  name: process.env.DEFAULT_USER_NAME || 'Usuario Demo',
  email: process.env.DEFAULT_USER_EMAIL || 'demo@mini-crm.local',
  isSystem: false,
}

const client = postgres(url, { max: 1 })
const db = drizzle(client)

try {
  const existingStage = await db.select({ id: stages.id }).from(stages).limit(1)
  if (existingStage.length > 0) {
    console.log('Etapas: ya existen; omitido.')
  } else {
    await db.insert(stages).values(DEFAULT_STAGES)
    console.log(`Etapas: insertadas ${DEFAULT_STAGES.length}.`)
  }

  for (const user of [defaultUser, MCP_AGENT]) {
    const [created] = await db
      .insert(users)
      .values(user)
      .onConflictDoNothing() // único índice: lower(email)
      .returning({ id: users.id })
    console.log(`Usuario ${user.email}: ${created ? 'creado' : 'ya existe; omitido'}.`)
  }
} finally {
  await client.end()
}
