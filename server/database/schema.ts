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
  // Origen del lead (clave de DEAL_SOURCES en shared/utils/deal-options.ts)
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
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (t) => [
  uniqueIndex('users_email_lower_idx').on(sql`lower(${t.email})`),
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
