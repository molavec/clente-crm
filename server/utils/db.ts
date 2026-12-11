import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from '../database/schema'

let _db: PostgresJsDatabase<typeof schema> | undefined

/** Conexión perezosa: se crea en la primera llamada con la URL de runtimeConfig. */
export function useDb() {
  if (!_db) {
    const { databaseUrl, demoMode } = useRuntimeConfig()
    // onnotice: silencia avisos NOTICE (p. ej. "already exists, skipping" de las migraciones).
    // Demo en serverless (Vercel + pooler de Neon): una conexión por instancia y sin prepared statements.
    const options = demoMode ? { max: 1, prepare: false } : {}
    _db = drizzle(postgres(databaseUrl, { onnotice: () => {}, ...options }), { schema })
  }
  return _db
}
