import { resetDemoData } from '../../database/demo-data'

// Reinicia los datos de la demo. Lo llama Vercel Cron (GET con Authorization: Bearer CRON_SECRET).
// Fuera de DEMO_MODE no existe (404).
export default defineEventHandler(async (event) => {
  if (!isDemoMode()) throw createError({ statusCode: 404, statusMessage: 'Not Found' })

  const { defaultUserEmail } = useRuntimeConfig()
  // CRON_SECRET (nombre que exige Vercel Cron) o NUXT_CRON_SECRET; se lee en ejecución
  const cronSecret = process.env.CRON_SECRET || useRuntimeConfig().cronSecret
  const token = getHeader(event, 'authorization')?.replace(/^Bearer\s+/, '') ?? ''
  if (!cronSecret || !safeEqual(token, cronSecret)) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })

  const log: string[] = []
  await resetDemoData(useDb(), {
    name: process.env.DEFAULT_USER_NAME || 'Usuario Demo',
    email: defaultUserEmail,
  }, (msg) => log.push(msg))
  return { ok: true, log }
})
