import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from '../database/schema'

let _db: PostgresJsDatabase<typeof schema> | undefined

/** Conexión perezosa: se crea en la primera llamada con la URL de runtimeConfig. */
export function useDb() {
  if (!_db) {
    const { databaseUrl, demoMode, dbServerless } = useRuntimeConfig()
    // onnotice: silencia avisos NOTICE (p. ej. "already exists, skipping" de las migraciones).
    // Serverless (Vercel + pooler de Neon o transaction pooler de Supabase): una conexión por instancia
    // y sin prepared statements, que esos poolers no admiten. Se activa sola en Vercel, con la demo
    // o con NUXT_DB_SERVERLESS=true.
    const serverless = demoMode || dbServerless || !!process.env.VERCEL
    const options = serverless ? { max: 1, prepare: false } : {}
    _db = drizzle(postgres(databaseUrl, { onnotice: () => {}, ...options }), { schema })
  }
  return _db
}
