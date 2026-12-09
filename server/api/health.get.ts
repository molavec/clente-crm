import { sql } from 'drizzle-orm'

// Healthcheck de Docker y proxies. Público (PUBLIC_API en server/middleware/auth.ts).
export default defineEventHandler(async (event) => {
  if (!isAppReady()) {
    setResponseStatus(event, 503)
    return { ok: false, status: getStartupError() ? 'error' : 'starting' }
  }
  try {
    await useDb().execute(sql`select 1`)
    return { ok: true }
  } catch {
    setResponseStatus(event, 503)
    return { ok: false, status: 'database-unavailable' }
  }
})
