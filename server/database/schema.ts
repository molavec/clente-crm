import { sql } from 'drizzle-orm'
import { pgTable, uuid, text, integer, doublePrecision, timestamp, date, boolean, jsonb, index, uniqueIndex, check, primaryKey } from 'drizzle-orm/pg-core'
import type { ActivityType, ContactValue, StageOutcome } from '../../shared/types/crm'
import type { FilterRule, ViewResource } from '../../shared/utils/filters'
import type { AppSettingsPatch, UserPreferencesPatch } from '../../shared/utils/settings'

/** Embudo de ventas: cada uno tiene sus propias etapas. */
export const pipelines = pgTable('pipelines', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  order: integer('order').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const stages = pgTable('stages', {
  id: uuid('id').defaultRandom().primaryKey(),
  // cascade: borrar un pipeline borra sus etapas (el servicio exige que no tengan deals)
  pipelineId: uuid('pipeline_id').references(() => pipelines.id, { onDelete: 'cascade' }).notNull(),
  name: text('name').notNull(),
  order: integer('order').notNull(),
  // Etapa de cierre: 'won' (ganado) o 'lost' (perdido); null en las etapas abiertas
  outcome: text('outcome').$type<NonNullable<StageOutcome>>(),
  // Probabilidad de cierre en % de los deals en esta etapa (Ganado 100, Perdido 0)
  probability: integer('probability').default(0).notNull(),
}, (t) => [
  check('stages_outcome_valid', sql`${t.outcome} in ('won', 'lost')`),
  check('stages_probability_range', sql`${t.probability} between 0 and 100`),
  // Como máximo una etapa de cada tipo de cierre por pipeline
  uniqueIndex('stages_pipeline_outcome_idx').on(t.pipelineId, t.outcome),
  index('stages_pipeline_id_idx').on(t.pipelineId),
])

export const companies = pgTable('companies', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  website: text('website'),
  industry: text('industry'),
  // Rango de personas (clave de COMPANY_SIZES en shared/utils/deal-options.ts)
  size: text('size'),
  // Varios correos y teléfonos (sin tipo); el primero de cada lista es el principal
  emails: text('emails').array().default(sql`'{}'::text[]`).notNull(),
  phones: text('phones').array().default(sql`'{}'::text[]`).notNull(),
  // Principales derivados (solo lectura)
  email: text('email').generatedAlwaysAs(sql`emails[1]`),
  phone: text('phone').generatedAlwaysAs(sql`phones[1]`),
  address: text('address'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (t) => [
  // Unicidad sin distinguir mayúsculas: "Acme" y "acme" son la misma empresa
  uniqueIndex('companies_name_lower_idx').on(sql`lower(${t.name})`),
])

export const contacts = pgTable('contacts', {
  id: uuid('id').defaultRandom().primaryKey(),
  firstName: text('first_name').notNull(),
  lastName: text('last_name'),
  // Nombre completo derivado (solo lectura): se usa para mostrar, ordenar y buscar
  name: text('name').generatedAlwaysAs(sql`first_name || coalesce(' ' || last_name, '')`).notNull(),
  // Varios correos y teléfonos con etiqueta; el primero de cada lista es el principal
  emails: jsonb('emails').$type<ContactValue[]>().default(sql`'[]'::jsonb`).notNull(),
  phones: jsonb('phones').$type<ContactValue[]>().default(sql`'[]'::jsonb`).notNull(),
  // Principales derivados (solo lectura), para listas, tarjetas y enlaces rápidos
  email: text('email').generatedAlwaysAs(sql`emails -> 0 ->> 'value'`),
  phone: text('phone').generatedAlwaysAs(sql`phones -> 0 ->> 'value'`),
  role: text('role'),
  companyId: uuid('company_id').references(() => companies.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (t) => [
  index('contacts_company_id_idx').on(t.companyId),
])

export const deals = pgTable('deals', {
  id: uuid('id').defaultRandom().primaryKey(),
  title: text('title').notNull(),
  value: integer('value').default(0).notNull(),
  // restrict: no se puede borrar una etapa que aún tiene deals
  stageId: uuid('stage_id').references(() => stages.id, { onDelete: 'restrict' }).notNull(),
  position: doublePrecision('position').notNull().default(1000),
  // Probabilidad de cierre en % (0–100)
  probability: integer('probability'),
  expectedCloseDate: date('expected_close_date', { mode: 'string' }),
  // Responsable: un usuario (persona); set null si se borra el usuario
  ownerId: uuid('owner_id').references(() => users.id, { onDelete: 'set null' }),
  // Origen del lead: texto libre. Los deals antiguos guardan una clave de DEAL_SOURCES (shared/utils/deal-options.ts)
  source: text('source'),
  tags: text('tags').array().default(sql`'{}'::text[]`).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull().$onUpdate(() => new Date()),
}, (t) => [
  check('deals_probability_range', sql`${t.probability} between 0 and 100`),
  index('deals_owner_id_idx').on(t.ownerId),
  // Cubre el filtro por etapa y el orden por posición del tablero
  index('deals_stage_position_idx').on(t.stageId, t.position),
])

/**
 * Contactos que participan en un deal. Uno puede ser el principal (índice único
 * parcial): de él salen el contacto y la empresa que muestran tablero y fichas.
 */
export const dealContacts = pgTable('deal_contacts', {
  dealId: uuid('deal_id').references(() => deals.id, { onDelete: 'cascade' }).notNull(),
  contactId: uuid('contact_id').references(() => contacts.id, { onDelete: 'cascade' }).notNull(),
  isPrimary: boolean('is_primary').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (t) => [
  primaryKey({ columns: [t.dealId, t.contactId] }),
  uniqueIndex('deal_contacts_primary_idx').on(t.dealId).where(sql`${t.isPrimary}`),
  index('deal_contacts_contact_id_idx').on(t.contactId),
])

export const activities = pgTable('activities', {
  id: uuid('id').defaultRandom().primaryKey(),
  dealId: uuid('deal_id').references(() => deals.id, { onDelete: 'cascade' }).notNull(),
  type: text('type').$type<ActivityType>().default('note').notNull(),
  content: text('content').notNull(),
  // Quién hizo la acción; null en las entradas antiguas y en las automáticas sin usuario
  authorId: uuid('author_id').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (t) => [
  index('activities_deal_id_idx').on(t.dealId),
])

export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  // Usuarios de sistema (p. ej. "Agente MCP"): autores automáticos, no personas
  isSystem: boolean('is_system').default(false).notNull(),
  // Preferencias personales (shared/utils/settings.ts): solo lo que difiere del valor por defecto
  preferences: jsonb('preferences').$type<UserPreferencesPatch>().default(sql`'{}'::jsonb`).notNull(),
  // Login (solo con NUXT_PUBLIC_LOGIN_ENABLED): hash scrypt de nuxt-auth-utils; null = sin contraseña
  passwordHash: text('password_hash'),
  // Las sesiones abiertas antes de este momento dejan de valer
  passwordChangedAt: timestamp('password_changed_at'),
  // Enlace de restablecimiento vigente (uno por persona): solo el hash sha256 del token
  resetTokenHash: text('reset_token_hash'),
  resetTokenExpiresAt: timestamp('reset_token_expires_at'),
  // Cuenta de Google enlazada (claim `sub`): se enlaza por él y no solo por email
  googleSub: text('google_sub'),
  // Desactivado: no puede iniciar sesión ni usar sus tokens
  disabledAt: timestamp('disabled_at'),
  lastLoginAt: timestamp('last_login_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (t) => [
  uniqueIndex('users_email_lower_idx').on(sql`lower(${t.email})`),
  uniqueIndex('users_google_sub_idx').on(t.googleSub),
])

/**
 * Notas de texto sobre un deal, un contacto o una empresa.
 * Exactamente una de las tres FKs tiene valor (CHECK); así hay integridad
 * referencial real y las notas se borran junto con su objetivo.
 */
export const notes = pgTable('notes', {
  id: uuid('id').defaultRandom().primaryKey(),
  content: text('content').notNull(),
  authorId: uuid('author_id').references(() => users.id, { onDelete: 'restrict' }).notNull(),
  // Quién la editó por última vez; null si nunca se editó
  updatedBy: uuid('updated_by').references(() => users.id, { onDelete: 'set null' }),
  dealId: uuid('deal_id').references(() => deals.id, { onDelete: 'cascade' }),
  contactId: uuid('contact_id').references(() => contacts.id, { onDelete: 'cascade' }),
  companyId: uuid('company_id').references(() => companies.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull().$onUpdate(() => new Date()),
}, (t) => [
  check('notes_single_target', sql`num_nonnulls(${t.dealId}, ${t.contactId}, ${t.companyId}) = 1`),
  index('notes_deal_id_idx').on(t.dealId),
  index('notes_contact_id_idx').on(t.contactId),
  index('notes_company_id_idx').on(t.companyId),
  index('notes_author_id_idx').on(t.authorId),
])

/**
 * Archivos adjuntos de una nota. La fila nace `pending` al pedir la subida y pasa a `ready`
 * cuando el servidor comprobó el archivo en el almacenamiento. `noteId` es null mientras la
 * nota aún no existe (se adjunta al redactarla) o ya se borró (set null, para no perder el rastro
 * del objeto en el bucket); la limpieza borra archivo y fila de los adjuntos sin nota tras unas horas.
 */
export const noteAttachments = pgTable('note_attachments', {
  id: uuid('id').defaultRandom().primaryKey(),
  noteId: uuid('note_id').references(() => notes.id, { onDelete: 'set null' }),
  // Clave del objeto en el almacenamiento (uuid + extensión), generada por el servidor
  filename: text('filename').notNull().unique(),
  originalName: text('original_name').notNull(),
  mimeType: text('mime_type').notNull(),
  size: integer('size').notNull(),
  status: text('status').$type<'pending' | 'ready'>().default('pending').notNull(),
  uploadedBy: uuid('uploaded_by').references(() => users.id, { onDelete: 'restrict' }).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (t) => [
  check('note_attachments_status_valid', sql`${t.status} in ('pending', 'ready')`),
  index('note_attachments_note_id_idx').on(t.noteId),
])

/**
 * Vistas guardadas de un listado (deals, contactos o empresas): un conjunto de
 * filtros con nombre, de cada usuario. Las vistas por defecto no están aquí:
 * viven en shared/utils/views.ts y no se pueden editar ni borrar.
 */
export const savedViews = pgTable('saved_views', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  // VIEW_RESOURCES de shared/utils/filters.ts
  resource: text('resource').$type<ViewResource>().notNull(),
  name: text('name').notNull(),
  // FilterRule[] de shared/utils/filters.ts
  filters: jsonb('filters').$type<FilterRule[]>().default(sql`'[]'::jsonb`).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (t) => [
  check('saved_views_resource_valid', sql`${t.resource} in ('deals', 'contacts', 'companies')`),
  index('saved_views_user_id_idx').on(t.userId),
])

/**
 * Configuración general de la organización: una sola fila (id 'global') con todo
 * el objeto en jsonb. Se guarda solo lo cambiado; al leer se completa con
 * DEFAULT_APP_SETTINGS (shared/utils/settings.ts).
 */
export const appSettings = pgTable('app_settings', {
  id: text('id').default('global').primaryKey(),
  data: jsonb('data').$type<AppSettingsPatch>().default(sql`'{}'::jsonb`).notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull().$onUpdate(() => new Date()),
  updatedBy: uuid('updated_by').references(() => users.id, { onDelete: 'set null' }),
}, (t) => [
  check('app_settings_single_row', sql`${t.id} = 'global'`),
])

// ─── OAuth para clientes MCP ────────────────────────────────────────────────
// Tokens, códigos y secretos se guardan solo como hash (sha256): la base no tiene nada usable.

/** Apps y agentes que se registran solos (RFC 7591) para conectarse al MCP. */
export const oauthClients = pgTable('oauth_clients', {
  id: uuid('id').defaultRandom().primaryKey(),
  // Identificador público que usa el cliente (nxc_client_…)
  clientId: text('client_id').notNull().unique(),
  // null: cliente público (PKCE sin secreto, token_endpoint_auth_method 'none')
  clientSecretHash: text('client_secret_hash'),
  clientName: text('client_name').notNull(),
  redirectUris: jsonb('redirect_uris').$type<string[]>().notNull(),
  tokenEndpointAuthMethod: text('token_endpoint_auth_method')
    .$type<'none' | 'client_secret_post' | 'client_secret_basic'>()
    .default('none')
    .notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

/** Códigos de autorización: de un solo uso, viven 10 minutos. */
export const oauthCodes = pgTable('oauth_codes', {
  id: uuid('id').defaultRandom().primaryKey(),
  codeHash: text('code_hash').notNull().unique(),
  clientId: uuid('client_id').notNull().references(() => oauthClients.id, { onDelete: 'cascade' }),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  redirectUri: text('redirect_uri').notNull(),
  // PKCE S256
  codeChallenge: text('code_challenge').notNull(),
  scope: text('scope').default('mcp').notNull(),
  // RFC 8707: recurso pedido (la URL del MCP)
  resource: text('resource'),
  expiresAt: timestamp('expires_at').notNull(),
  usedAt: timestamp('used_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

/**
 * Tokens Bearer del MCP: los emitidos por OAuth (con cliente y refresh token) y las
 * claves personales creadas en Configuración (sin cliente). Siempre a nombre de un usuario.
 */
export const apiTokens = pgTable('api_tokens', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  // OAuth: el nombre del cliente; clave personal: el que le dio el usuario
  name: text('name').notNull(),
  tokenHash: text('token_hash').notNull().unique(),
  // Inicio del token para reconocerlo en la lista (nxc_at_1a2b…)
  tokenPrefix: text('token_prefix').notNull(),
  refreshTokenHash: text('refresh_token_hash').unique(),
  clientId: uuid('client_id').references(() => oauthClients.id, { onDelete: 'cascade' }),
  scope: text('scope').default('mcp').notNull(),
  // null: no vence (claves personales)
  expiresAt: timestamp('expires_at'),
  refreshExpiresAt: timestamp('refresh_expires_at'),
  lastUsedAt: timestamp('last_used_at'),
  revokedAt: timestamp('revoked_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (t) => [
  index('api_tokens_user_id_idx').on(t.userId),
])
