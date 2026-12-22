import { parseArgs } from 'node:util'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { createResetToken } from './password-reset'

// Comando de administración: genera un enlace para que una persona elija una contraseña nueva.
//   pnpm user:reset-password persona@empresa.cl --url https://mi-crm.cl
//   docker compose exec app node .output/cli/reset-password.mjs persona@empresa.cl --url https://mi-crm.cl

const USAGE = 'Uso: reset-password <email> [--url https://mi-crm.cl]'

const main = async () => {
  const { values, positionals } = parseArgs({ options: { url: { type: 'string' } }, allowPositionals: true })
  const [email] = positionals
  if (!email) throw new Error(USAGE)

  const databaseUrl = process.env.MIGRATION_DATABASE_URL || process.env.NUXT_DATABASE_URL || process.env.DATABASE_URL
  if (!databaseUrl) throw new Error('Define DATABASE_URL (o NUXT_DATABASE_URL) con la conexión a la base.')

  const client = postgres(databaseUrl, { max: 1, prepare: false, onnotice: () => {} })
  try {
    const reset = await createResetToken(drizzle(client), email)
    // El token va en el fragmento (#): el navegador no lo envía al servidor ni queda en sus logs
    const path = `/reset-password#token=${reset.token}`
    console.log(`Enlace para ${reset.email} (un solo uso, vence ${reset.expiresAt.toLocaleString('es-CL')}):\n`)
    console.log(values.url ? `${values.url.replace(/\/+$/, '')}${path}` : `<la dirección de tu CRM>${path}`)
  } finally {
    await client.end()
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})
