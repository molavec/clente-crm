// Configuración general (global) y preferencias de cada usuario: objetos JSON en jsonb.
// La base guarda solo lo que se cambió; resolve* lo completa con los valores por defecto.
import { eq } from 'drizzle-orm'
import { appSettings, pipelines, users } from '../database/schema'

/** Configuración global completa. */
export async function getAppSettings() {
  const [row] = await useDb().select({ data: appSettings.data }).from(appSettings).where(eq(appSettings.id, 'global'))
  return resolveAppSettings(row?.data)
}

/**
 * Aplica un cambio parcial (campo a campo dentro de cada grupo) y devuelve la
 * configuración completa. Se valida el resultado entero, no solo el cambio.
 */
export async function updateAppSettings(patch: AppSettingsPatch, userId: string) {
  const [row] = await useDb().select({ data: appSettings.data }).from(appSettings).where(eq(appSettings.id, 'global'))
  const stored = mergeStored(row?.data ?? {}, patch)
  const full = parseWith(appSettingsSchema, mergeAppSettings(DEFAULT_APP_SETTINGS, stored))

  const pipelineId = full.deals.defaultPipelineId
  if (pipelineId) {
    const [exists] = await useDb().select({ id: pipelines.id }).from(pipelines).where(eq(pipelines.id, pipelineId))
    if (!exists) throw createError({ statusCode: 400, statusMessage: 'El pipeline por defecto no existe' })
  }

  await useDb().insert(appSettings)
    .values({ id: 'global', data: stored, updatedBy: userId })
    .onConflictDoUpdate({ target: appSettings.id, set: { data: stored, updatedBy: userId } })
  return resolveAppSettings(stored)
}

/** Preferencias completas del usuario. */
export async function getUserPreferences(userId: string) {
  const [row] = await useDb().select({ preferences: users.preferences }).from(users).where(eq(users.id, userId))
  return resolveUserPreferences(row?.preferences)
}

export async function updateUserPreferences(patch: UserPreferencesPatch, userId: string) {
  const [row] = await useDb().select({ preferences: users.preferences }).from(users).where(eq(users.id, userId))
  const stored = mergeStored(row?.preferences ?? {}, patch)
  parseWith(userPreferencesSchema, mergeUserPreferences(DEFAULT_USER_PREFERENCES, stored))
  await useDb().update(users).set({ preferences: stored }).where(eq(users.id, userId))
  return resolveUserPreferences(stored)
}

/** Etapas de un pipeline nuevo: las abiertas de la configuración y, al final, Ganado y Perdido. */
export async function getNewPipelineStages() {
  const { deals } = await getAppSettings()
  return [
    ...deals.defaultStages.map((s, i) => ({ name: s.name, probability: s.probability, outcome: null, order: i + 1 })),
    { name: 'Ganado', probability: 100, outcome: 'won' as const, order: deals.defaultStages.length + 1 },
    { name: 'Perdido', probability: 0, outcome: 'lost' as const, order: deals.defaultStages.length + 2 },
  ]
}

/** Junta lo guardado con un cambio, grupo a grupo (sin completar con los valores por defecto). */
const mergeStored = <T extends Record<string, object | undefined>>(stored: T, patch: T): T => {
  const result: Record<string, object> = { ...stored } as Record<string, object>
  for (const [group, value] of Object.entries(patch)) {
    if (value) result[group] = { ...result[group], ...value }
  }
  return result as T
}
