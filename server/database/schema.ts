import { sql } from 'drizzle-orm'
import { pgTable, uuid, text, integer, doublePrecision, timestamp, index, uniqueIndex } from 'drizzle-orm/pg-core'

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
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (t) => [
  // Unicidad sin distinguir mayúsculas: "Acme" y "acme" son la misma empresa
  uniqueIndex('companies_name_lower_idx').on(sql`lower(${t.name})`),
])

export const contacts = pgTable('contacts', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  email: text('email'),
  phone: text('phone'),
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
