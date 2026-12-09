import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from '../database/schema'

let _db: PostgresJsDatabase<typeof schema> | undefined

/** Conexión perezosa: se crea en la primera llamada con la URL de runtimeConfig. */
export function useDb() {
  if (!_db) {
    const { databaseUrl } = useRuntimeConfig()
    // onnotice: silencia avisos NOTICE (p. ej. "already exists, skipping" de las migraciones)
    _db = drizzle(postgres(databaseUrl, { onnotice: () => {} }), { schema })
  }
  return _db
}
