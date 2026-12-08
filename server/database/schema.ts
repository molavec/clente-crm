import { sql } from 'drizzle-orm'
import { pgTable, uuid, text, integer, doublePrecision, timestamp, boolean, jsonb, index, uniqueIndex, check } from 'drizzle-orm/pg-core'
import type { ContactValue } from '../../shared/types/crm'

export const stages = pgTable('stages', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  color: text('color').default('badge-neutral').notNull(),
  order: integer('order').notNull(),
})

export const companies = pgTable('companies', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  website: text('website'),
  industry: text('industry'),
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
  contactId: uuid('contact_id').references(() => contacts.id, { onDelete: 'set null' }),
  position: doublePrecision('position').notNull().default(1000),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull().$onUpdate(() => new Date()),
}, (t) => [
  // Cubre el filtro por etapa y el orden por posición del tablero
  index('deals_stage_position_idx').on(t.stageId, t.position),
  index('deals_contact_id_idx').on(t.contactId),
])

export const activities = pgTable('activities', {
  id: uuid('id').defaultRandom().primaryKey(),
  dealId: uuid('deal_id').references(() => deals.id, { onDelete: 'cascade' }).notNull(),
  type: text('type').default('note').notNull(), // 'note' | 'stage_change' | 'mcp_action'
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
