import { resolve } from 'node:path'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { ensureDefaults } from '../database/bootstrap'

// Arranque en producción (imagen Docker): aplica migraciones y crea los datos iniciales.
// Se activa con NUXT_AUTO_MIGRATE=true; en desarrollo se usan pnpm db:migrate y db:seed.

const MAX_ATTEMPTS = 10
const INSECURE_VALUES = ['dev-secret-key', 'postgres', 'changeme', '']

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

const warnInsecureConfig = () => {
  const config = useRuntimeConfig()
  const warnings: string[] = []
  if (INSECURE_VALUES.includes(config.mcpApiKey)) warnings.push('MCP_API_KEY tiene el valor de desarrollo: cualquiera puede usar /mcp.')
  if (/:\/\/[^:]+:(postgres)?@/.test(config.databaseUrl)) warnings.push('La contraseña de PostgreSQL es la de desarrollo.')
  if (config.public.login.enabled && (process.env.NUXT_APP_SECRET ?? '').length < 32) {
    warnings.push('Login activo sin NUXT_APP_SECRET de 32+ caracteres.')
  }
  for (const w of warnings) console.warn(`[clentecrm] ⚠ ${w}`)
}

const run = async () => {
  const config = useRuntimeConfig()
  const migrationsFolder = resolve(config.migrationsDir)
  for (let attempt = 1; ; attempt++) {
    try {
      await migrate(useDb(), { migrationsFolder })
      break
    } catch (error) {
      const code = (error as { code?: string }).code
      // Solo se reintenta si la base aún no acepta conexiones
      if (attempt >= MAX_ATTEMPTS || !['ECONNREFUSED', 'ENOTFOUND', 'EAI_AGAIN', '57P03'].includes(code ?? '')) throw error
      console.log(`[clentecrm] Esperando a PostgreSQL (${attempt}/${MAX_ATTEMPTS})…`)
      await wait(Math.min(1000 * 2 ** attempt, 10_000))
    }
  }
  console.log('[clentecrm] Migraciones aplicadas.')
  await ensureDefaults(useDb(), {
    name: process.env.DEFAULT_USER_NAME || 'Usuario Demo',
    email: config.defaultUserEmail,
    password: process.env.DEFAULT_USER_PASSWORD || '',
  }, (msg) => console.log(`[clentecrm] ${msg}`))
}

export default defineNitroPlugin(() => {
  const config = useRuntimeConfig()
  if (!config.autoMigrate) {
    markAppReady()
    return
  }
  warnInsecureConfig()
  run()
    .then(() => {
      markAppReady()
      console.log('[clentecrm] Listo.')
    })
    .catch((error) => {
      markStartupFailed(String(error?.message ?? error))
      console.error('[clentecrm] Falló el arranque:', error)
      process.exit(1)
    })
})
