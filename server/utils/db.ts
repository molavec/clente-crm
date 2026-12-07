import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from '../database/schema'

let _db: PostgresJsDatabase<typeof schema> | undefined

/** Conexión perezosa: se crea en la primera llamada con la URL de runtimeConfig. */
export function useDb() {
  if (!_db) {
    const { databaseUrl } = useRuntimeConfig()
    _db = drizzle(postgres(databaseUrl), { schema })
  }
  return _db
}
