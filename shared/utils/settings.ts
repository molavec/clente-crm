// Configuración general: un objeto JSON global (tabla app_settings) y uno por usuario
// (users.preferences). La base guarda solo lo que se cambió; al leer se completa con los
// valores por defecto de aquí, así que agregar una opción no requiere migración.
import { z } from 'zod'
import { DATE_RANGE_PRESETS, type DateRangePreset } from './date-ranges'

// ─── Opciones ──────────────────────────────────────────────────────────────

export const CURRENCIES = [
  { value: 'CLP', label: 'Peso chileno (CLP)', decimals: 0 },
  { value: 'USD', label: 'Dólar estadounidense (USD)', decimals: 2 },
  { value: 'EUR', label: 'Euro (EUR)', decimals: 2 },
  { value: 'MXN', label: 'Peso mexicano (MXN)', decimals: 2 },
  { value: 'ARS', label: 'Peso argentino (ARS)', decimals: 0 },
  { value: 'COP', label: 'Peso colombiano (COP)', decimals: 0 },
  { value: 'PEN', label: 'Sol peruano (PEN)', decimals: 2 },
] as const

export const LOCALES = [
  { value: 'es-CL', label: 'Español (Chile)' },
  { value: 'es-ES', label: 'Español (España)' },
  { value: 'es-MX', label: 'Español (México)' },
  { value: 'es-AR', label: 'Español (Argentina)' },
  { value: 'en-US', label: 'Inglés (Estados Unidos)' },
] as const

export const LANGUAGES = [
  { value: 'es', label: 'Español' },
  { value: 'en', label: 'English' },
] as const

export const TIMEZONES = [
  'America/Santiago', 'America/Buenos_Aires', 'America/Bogota', 'America/Lima',
  'America/Mexico_City', 'America/New_York', 'Europe/Madrid', 'UTC',
] as const

export const DATE_FORMATS = [
  { value: 'short', label: 'Corta (08-12-2026)' },
  { value: 'medium', label: 'Media (8 dic 2026)' },
  { value: 'long', label: 'Larga (8 de diciembre de 2026)' },
] as const

export const WEEK_STARTS = [
  { value: 'monday', label: 'Lunes' },
  { value: 'sunday', label: 'Domingo' },
] as const

export const THEME_MODES = [
  { value: 'system', label: 'Según el sistema' },
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Oscuro' },
] as const

export const DENSITIES = [
  { value: 'comfortable', label: 'Cómoda' },
  { value: 'compact', label: 'Compacta' },
] as const

export const BOARD_VIEWS = [
  { value: 'kanban', label: 'Kanban' },
  { value: 'list', label: 'Lista' },
] as const

export const CARD_FIELDS = [
  { value: 'value', label: 'Valor' },
  { value: 'company', label: 'Empresa' },
  { value: 'contact', label: 'Contacto' },
  { value: 'closeDate', label: 'Cierre estimado' },
  { value: 'probability', label: 'Probabilidad' },
  { value: 'owner', label: 'Responsable' },
] as const

export const CONTACT_REQUIRED_FIELDS = [
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Teléfono' },
  { value: 'company', label: 'Empresa' },
] as const

export const DUPLICATE_CHECKS = [
  { value: 'none', label: 'No revisar' },
  { value: 'email', label: 'Por email' },
  { value: 'email_phone', label: 'Por email o teléfono' },
] as const

export const DIGESTS = [
  { value: 'off', label: 'Sin resumen' },
  { value: 'daily', label: 'Diario' },
  { value: 'weekly', label: 'Semanal' },
] as const

export const MCP_TOOLS = ['create-lead', 'companies-search', 'add-note', 'get-notes'] as const

/** Período inicial del tablero: cualquier rango típico salvo el personalizado. */
export const DEFAULT_DATE_RANGE_OPTIONS = DATE_RANGE_PRESETS.filter((p) => p.key !== 'custom')

const values = <T extends readonly { value: string }[]>(list: T) =>
  list.map((o) => o.value) as unknown as [T[number]['value'], ...T[number]['value'][]]

// ─── Esquemas (estrictos: validan lo que se guarda) ─────────────────────────

const stageName = z.string().trim().min(1, 'La etapa necesita un nombre').max(60)

export const appSettingsShape = {
  organization: z.object({
    name: z.string().trim().min(1, 'El nombre es obligatorio').max(60),
    logoUrl: z.union([z.literal(''), z.url('URL inválida').max(500)]),
    timezone: z.enum(TIMEZONES),
  }),
  regional: z.object({
    currency: z.enum(values(CURRENCIES)),
    locale: z.enum(values(LOCALES)),
    language: z.enum(values(LANGUAGES)),
    dateFormat: z.enum(values(DATE_FORMATS)),
    weekStart: z.enum(values(WEEK_STARTS)),
  }),
  deals: z.object({
    defaultPipelineId: z.uuid().nullable(),
    /** Etapas abiertas de un pipeline nuevo; Ganado y Perdido se agregan siempre al final. */
    defaultStages: z.array(z.object({ name: stageName, probability: z.number().int().min(0).max(100) }))
      .min(1, 'Debe haber al menos una etapa abierta').max(12, 'Máximo 12 etapas')
      .refine((list) => new Set(list.map((s) => s.name.toLowerCase())).size === list.length, 'Hay etapas con el mismo nombre'),
    defaultDateRange: z.enum(DEFAULT_DATE_RANGE_OPTIONS.map((p) => p.key) as [DateRangePreset, ...DateRangePreset[]]),
    staleAfterDays: z.number().int().min(0).max(365),
    requireCloseDate: z.boolean(),
    lostReasons: z.array(z.string().trim().min(1).max(60)).max(20),
  }),
  contacts: z.object({
    requiredFields: z.array(z.enum(values(CONTACT_REQUIRED_FIELDS))),
    duplicateCheck: z.enum(values(DUPLICATE_CHECKS)),
  }),
  mcp: z.object({
    enabled: z.boolean(),
    agentName: z.string().trim().min(1).max(60),
    allowedTools: z.array(z.enum(MCP_TOOLS)),
  }),
  notifications: z.object({
    email: z.boolean(),
    digest: z.enum(values(DIGESTS)),
  }),
}

export const userPreferencesShape = {
  appearance: z.object({
    theme: z.enum(values(THEME_MODES)),
    density: z.enum(values(DENSITIES)),
    panelOpenByDefault: z.boolean(),
  }),
  /** null: usa el valor global. */
  regional: z.object({
    language: z.enum(values(LANGUAGES)).nullable(),
    timezone: z.enum(TIMEZONES).nullable(),
  }),
  deals: z.object({
    defaultView: z.enum(values(BOARD_VIEWS)),
    cardFields: z.array(z.enum(values(CARD_FIELDS))),
  }),
}

export type AppSettings = { [K in keyof typeof appSettingsShape]: z.infer<(typeof appSettingsShape)[K]> }
export type UserPreferences = { [K in keyof typeof userPreferencesShape]: z.infer<(typeof userPreferencesShape)[K]> }
export type AppSettingsGroup = keyof AppSettings
export type UserPreferencesGroup = keyof UserPreferences

export const appSettingsSchema = z.object(appSettingsShape)
export const userPreferencesSchema = z.object(userPreferencesShape)

/** Cambio parcial: cualquier grupo, y dentro de él cualquier campo. */
const patchSchema = <S extends Record<string, z.ZodObject>>(shape: S) =>
  z.object(Object.fromEntries(Object.entries(shape).map(([k, v]) => [k, v.partial().optional()])) as { [K in keyof S]: z.ZodOptional<ReturnType<S[K]['partial']>> })

export const appSettingsPatchSchema = patchSchema(appSettingsShape)
export const userPreferencesPatchSchema = patchSchema(userPreferencesShape)
export type AppSettingsPatch = z.infer<typeof appSettingsPatchSchema>
export type UserPreferencesPatch = z.infer<typeof userPreferencesPatchSchema>

// ─── Valores por defecto ───────────────────────────────────────────────────

export const DEFAULT_APP_SETTINGS: AppSettings = {
  organization: { name: 'Clente CRM', logoUrl: '', timezone: 'America/Santiago' },
  regional: { currency: 'CLP', locale: 'es-CL', language: 'es', dateFormat: 'medium', weekStart: 'monday' },
  deals: {
    defaultPipelineId: null,
    defaultStages: [
      { name: 'Nuevo Lead', probability: 10 },
      { name: 'Contactado', probability: 30 },
      { name: 'Propuesta Enviada', probability: 60 },
    ],
    defaultDateRange: 'all',
    staleAfterDays: 30,
    requireCloseDate: false,
    lostReasons: ['Precio', 'Competencia', 'Sin respuesta'],
  },
  contacts: { requiredFields: [], duplicateCheck: 'email' },
  mcp: { enabled: true, agentName: 'Agente MCP', allowedTools: [...MCP_TOOLS] },
  notifications: { email: false, digest: 'off' },
}

export const DEFAULT_USER_PREFERENCES: UserPreferences = {
  appearance: { theme: 'system', density: 'comfortable', panelOpenByDefault: true },
  regional: { language: null, timezone: null },
  deals: { defaultView: 'kanban', cardFields: ['value', 'company', 'closeDate'] },
}

// ─── Lectura y mezcla ──────────────────────────────────────────────────────

type Shape = Record<string, z.ZodObject>

/**
 * Completa lo guardado con los valores por defecto, grupo a grupo. Un grupo
 * inválido (p. ej. una opción que ya no existe) vuelve a su valor por defecto.
 */
const resolveWith = <T extends Record<string, object>>(shape: Shape, defaults: T, stored: unknown): T => {
  const data = (stored && typeof stored === 'object' ? stored : {}) as Record<string, unknown>
  return Object.fromEntries(Object.entries(defaults).map(([group, def]) => {
    const merged = { ...def, ...(data[group] as object | undefined) }
    const parsed = shape[group]!.safeParse(merged)
    return [group, parsed.success ? parsed.data : def]
  })) as T
}

/** Junta un cambio parcial con lo actual, campo a campo dentro de cada grupo. */
const mergeWith = <T extends Record<string, object>>(current: T, patch: Partial<Record<keyof T, object | undefined>>): T =>
  Object.fromEntries(Object.entries(current).map(([group, value]) => [group, { ...value, ...patch[group as keyof T] }])) as T

export const resolveAppSettings = (stored: unknown) => resolveWith(appSettingsShape, DEFAULT_APP_SETTINGS, stored)
export const resolveUserPreferences = (stored: unknown) => resolveWith(userPreferencesShape, DEFAULT_USER_PREFERENCES, stored)
export const mergeAppSettings = (current: AppSettings, patch: AppSettingsPatch) => mergeWith(current, patch)
export const mergeUserPreferences = (current: UserPreferences, patch: UserPreferencesPatch) => mergeWith(current, patch)

// ─── Grupos de la página de configuración ──────────────────────────────────

export const SETTINGS_GROUPS = [
  { id: 'organization', scope: 'app', label: 'Organización', description: 'Nombre y datos de la empresa que usa el CRM.' },
  { id: 'regional', scope: 'app', label: 'Regional', description: 'Moneda, formato de números y fechas, idioma.' },
  { id: 'appearance', scope: 'user', label: 'Apariencia', description: 'Tema y diseño. Solo para ti.' },
  { id: 'account', scope: 'user', label: 'Mi cuenta', description: 'Tu contraseña. Solo para ti.', requiresLogin: true },
  { id: 'deals', scope: 'app', label: 'Deals y pipelines', description: 'Valores iniciales del tablero y de los pipelines nuevos.' },
  { id: 'contacts', scope: 'app', label: 'Contactos', description: 'Reglas de los formularios de contactos.' },
  { id: 'mcp', scope: 'app', label: 'Agentes IA y API', description: 'Acceso de agentes IA, flujos y scripts al CRM.' },
  { id: 'notifications', scope: 'app', label: 'Notificaciones', description: 'Avisos por correo y resúmenes.' },
] as const

export type SettingsGroupId = (typeof SETTINGS_GROUPS)[number]['id']

/** Grupos que se muestran: algunos solo tienen sentido con el login activo. */
export const getSettingsGroups = (loginEnabled: boolean) =>
  SETTINGS_GROUPS.filter((g) => loginEnabled || !('requiresLogin' in g))

export const isSettingsGroup = (id: unknown): id is SettingsGroupId => SETTINGS_GROUPS.some((g) => g.id === id)
