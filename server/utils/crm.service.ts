import { eq, asc, desc, ilike, or, inArray, sql } from 'drizzle-orm'
import { stages, companies, contacts, deals, activities, notes, users } from '../database/schema'

const POSITION_GAP = 1000

type ActivitySource = 'ui' | 'mcp'

export async function listStages() {
  return useDb().select().from(stages).orderBy(asc(stages.order))
}

export async function getBoardData() {
  const db = useDb()
  const allStages = await listStages()
  const rows = await db
    .select({ deal: deals, contact: contacts, company: companies })
    .from(deals)
    .leftJoin(contacts, eq(deals.contactId, contacts.id))
    .leftJoin(companies, eq(contacts.companyId, companies.id))
    .orderBy(asc(deals.position))

  return allStages.map((stage) => ({
    ...stage,
    deals: rows
      .filter((row) => row.deal.stageId === stage.id)
      .map((row) => ({ ...row.deal, contact: row.contact, company: row.company })),
  }))
}

/** Posición al final de una etapa: max(position) + GAP. */
async function nextPositionInStage(tx: ReturnType<typeof useDb>, stageId: string) {
  const [row] = await tx
    .select({ max: sql<number | null>`max(${deals.position})` })
    .from(deals)
    .where(eq(deals.stageId, stageId))
  return (row?.max ?? 0) + POSITION_GAP
}

async function assertStageExists(tx: ReturnType<typeof useDb>, stageId: string) {
  const [stage] = await tx.select().from(stages).where(eq(stages.id, stageId))
  if (!stage) throw createError({ statusCode: 404, statusMessage: `Etapa no encontrada: ${stageId}` })
  return stage
}

/**
 * Busca la empresa por nombre sin distinguir mayúsculas; si no existe, la crea.
 * El índice único sobre lower(name) evita duplicados si dos peticiones compiten:
 * la que pierde no inserta (onConflictDoNothing) y vuelve a buscar.
 */
async function findOrCreateCompany(tx: ReturnType<typeof useDb>, name: string) {
  const byName = () => tx
    .select({ id: companies.id })
    .from(companies)
    .where(eq(sql`lower(${companies.name})`, name.toLowerCase()))

  const [existing] = await byName()
  if (existing) return existing.id

  const [created] = await tx.insert(companies).values({ name }).onConflictDoNothing().returning({ id: companies.id })
  if (created) return created.id

  const [raced] = await byName()
  return raced!.id
}

export async function createDeal(input: CreateDealInput, source: ActivitySource = 'ui') {
  return useDb().transaction(async (tx) => {
    const db = tx as unknown as ReturnType<typeof useDb>
    await assertStageExists(db, input.stageId)

    let contactId: string | null = input.contactId ?? null

    if (contactId) {
      const [existing] = await db.select({ id: contacts.id }).from(contacts).where(eq(contacts.id, contactId))
      if (!existing) throw createError({ statusCode: 404, statusMessage: `Contacto no encontrado: ${contactId}` })
    } else if (input.contactName) {
      let companyId: string | null = null
      if (input.company) {
        companyId = await findOrCreateCompany(db, input.company)
      }
      const [contact] = await db
        .insert(contacts)
        .values({
          ...capitalizePersonName(splitFullName(input.contactName)),
          emails: input.contactEmail ? [{ value: input.contactEmail, label: DEFAULT_LABEL.email }] : [],
          companyId,
        })
        .returning()
      contactId = contact!.id
    }

    const [deal] = await db
      .insert(deals)
      .values({
        title: input.title,
        value: input.value ?? 0,
        stageId: input.stageId,
        contactId,
        position: await nextPositionInStage(db, input.stageId),
      })
      .returning()

    await db.insert(activities).values({
      dealId: deal!.id,
      type: source === 'mcp' ? 'mcp_action' : 'note',
      content: source === 'mcp' ? 'Oportunidad creada por agente MCP' : 'Oportunidad creada',
    })

    return deal!
  })
}

export async function moveDeal(input: MoveDealInput, source: ActivitySource = 'ui') {
  return useDb().transaction(async (tx) => {
    const db = tx as unknown as ReturnType<typeof useDb>

    const [current] = await db
      .select({ deal: deals, stageName: stages.name })
      .from(deals)
      .innerJoin(stages, eq(deals.stageId, stages.id))
      .where(eq(deals.id, input.dealId))
    if (!current) throw createError({ statusCode: 404, statusMessage: `Deal no encontrado: ${input.dealId}` })

    const target = await assertStageExists(db, input.stageId)
    const stageChanged = current.deal.stageId !== target.id
    const position = input.position ?? await nextPositionInStage(db, target.id)

    const [updated] = await db
      .update(deals)
      .set({ stageId: target.id, position, updatedAt: new Date() })
      .where(eq(deals.id, input.dealId))
      .returning()

    // Solo se registra actividad si cambia la etapa o hay nota (un reordenamiento no ensucia el historial)
    if (stageChanged || input.note) {
      const parts: string[] = []
      if (stageChanged) parts.push(`Etapa: ${current.stageName} → ${target.name}`)
      if (input.note) parts.push(input.note)
      await db.insert(activities).values({
        dealId: input.dealId,
        type: source === 'mcp' ? 'mcp_action' : stageChanged ? 'stage_change' : 'note',
        content: parts.join(' · '),
      })
    }

    return updated!
  })
}

export async function searchCompanies(query: string, limit = 20) {
  const db = useDb()
  const pattern = `%${query}%`
  const found = await db
    .select()
    .from(companies)
    .where(or(ilike(companies.name, pattern), ilike(companies.industry, pattern)))
    .orderBy(asc(companies.name))
    .limit(limit)

  if (found.length === 0) return []

  // Una sola consulta para los contactos de todas las empresas encontradas
  const companyContacts = await db
    .select({ id: contacts.id, name: contacts.name, email: contacts.email, phone: contacts.phone, companyId: contacts.companyId })
    .from(contacts)
    .where(inArray(contacts.companyId, found.map((c) => c.id)))
    .orderBy(asc(contacts.name))

  return found.map((company) => ({
    ...company,
    contacts: companyContacts
      .filter((c) => c.companyId === company.id)
      .map(({ companyId: _companyId, ...contact }) => contact),
  }))
}

/** Contactos con su empresa y cuántos deals tienen. */
export async function listContacts() {
  return useDb()
    .select({
      id: contacts.id,
      name: contacts.name,
      emails: contacts.emails,
      phones: contacts.phones,
      email: contacts.email,
      phone: contacts.phone,
      createdAt: contacts.createdAt,
      company: { id: companies.id, name: companies.name },
      dealCount: sql<number>`count(${deals.id})::int`,
    })
    .from(contacts)
    .leftJoin(companies, eq(contacts.companyId, companies.id))
    .leftJoin(deals, eq(deals.contactId, contacts.id))
    .groupBy(contacts.id, companies.id)
    .orderBy(asc(contacts.name))
}

/** Empresas con cuántos contactos tienen y cuántos deals suman a través de ellos. */
export async function listCompanies() {
  return useDb()
    .select({
      id: companies.id,
      name: companies.name,
      website: companies.website,
      industry: companies.industry,
      createdAt: companies.createdAt,
      contactCount: sql<number>`count(distinct ${contacts.id})::int`,
      dealCount: sql<number>`count(${deals.id})::int`,
    })
    .from(companies)
    .leftJoin(contacts, eq(contacts.companyId, companies.id))
    .leftJoin(deals, eq(deals.contactId, contacts.id))
    .groupBy(companies.id)
    .orderBy(asc(companies.name))
}

// ─── Detalle ────────────────────────────────────────────────────────────────

function notFound(what: string, id: string): never {
  throw createError({ statusCode: 404, statusMessage: `${what} no encontrado: ${id}` })
}

export async function getDeal(id: string) {
  const [row] = await useDb()
    .select({
      deal: deals,
      stage: { id: stages.id, name: stages.name, color: stages.color },
      contact: contacts,
      company: companies,
    })
    .from(deals)
    .innerJoin(stages, eq(deals.stageId, stages.id))
    .leftJoin(contacts, eq(deals.contactId, contacts.id))
    .leftJoin(companies, eq(contacts.companyId, companies.id))
    .where(eq(deals.id, id))
  if (!row) notFound('Deal', id)
  return { ...row.deal, stage: row.stage, contact: row.contact, company: row.company }
}

export async function getContact(id: string) {
  const db = useDb()
  const [row] = await db
    .select({ contact: contacts, company: companies })
    .from(contacts)
    .leftJoin(companies, eq(contacts.companyId, companies.id))
    .where(eq(contacts.id, id))
  if (!row) notFound('Contacto', id)

  const contactDeals = await db
    .select({
      id: deals.id,
      title: deals.title,
      value: deals.value,
      stage: { id: stages.id, name: stages.name, color: stages.color },
    })
    .from(deals)
    .innerJoin(stages, eq(deals.stageId, stages.id))
    .where(eq(deals.contactId, id))
    .orderBy(asc(stages.order), asc(deals.position))

  return { ...row.contact, company: row.company, deals: contactDeals }
}

export async function getCompany(id: string) {
  const db = useDb()
  const [company] = await db.select().from(companies).where(eq(companies.id, id))
  if (!company) notFound('Empresa', id)

  const companyContacts = await db
    .select({
      id: contacts.id,
      name: contacts.name,
      email: contacts.email,
      phone: contacts.phone,
      dealCount: sql<number>`count(${deals.id})::int`,
    })
    .from(contacts)
    .leftJoin(deals, eq(deals.contactId, contacts.id))
    .where(eq(contacts.companyId, id))
    .groupBy(contacts.id)
    .orderBy(asc(contacts.name))

  // Deals de la empresa: los de sus contactos (un deal no tiene empresa propia)
  const companyDeals = await db
    .select({
      id: deals.id,
      title: deals.title,
      value: deals.value,
      stage: { id: stages.id, name: stages.name, color: stages.color },
      contact: { id: contacts.id, name: contacts.name },
    })
    .from(deals)
    .innerJoin(contacts, eq(deals.contactId, contacts.id))
    .innerJoin(stages, eq(deals.stageId, stages.id))
    .where(eq(contacts.companyId, id))
    .orderBy(asc(stages.order), asc(deals.position))

  return { ...company, contacts: companyContacts, deals: companyDeals }
}

// ─── Notas ──────────────────────────────────────────────────────────────────

const NOTE_TARGET_LABEL = { deal: 'Deal', contact: 'Contacto', company: 'Empresa' } as const

async function assertNoteTargetExists({ type, id }: NoteTarget) {
  const table = { deal: deals, contact: contacts, company: companies }[type]
  const [row] = await useDb().select({ id: table.id }).from(table).where(eq(table.id, id))
  if (!row) notFound(NOTE_TARGET_LABEL[type], id)
}

/** Select base: nota + autor + deal de origen (para mostrar de qué deal viene). */
function selectNotes() {
  return useDb()
    .select({
      id: notes.id,
      content: notes.content,
      createdAt: notes.createdAt,
      updatedAt: notes.updatedAt,
      author: { id: users.id, name: users.name, isSystem: users.isSystem },
      deal: { id: deals.id, title: deals.title },
    })
    .from(notes)
    .innerJoin(users, eq(notes.authorId, users.id))
    .leftJoin(deals, eq(notes.dealId, deals.id))
}

/**
 * Notas visibles desde un objetivo:
 * - deal: las suyas
 * - contact: las suyas + las de todos sus deals
 * - company: solo las suyas
 */
export async function listNotes(target: NoteTarget) {
  await assertNoteTargetExists(target)

  const where = {
    deal: () => eq(notes.dealId, target.id),
    contact: () => or(
      eq(notes.contactId, target.id),
      inArray(notes.dealId, useDb().select({ id: deals.id }).from(deals).where(eq(deals.contactId, target.id))),
    ),
    company: () => eq(notes.companyId, target.id),
  }[target.type]()

  return selectNotes().where(where).orderBy(desc(notes.createdAt))
}

export async function createNote(target: NoteTarget, content: string, authorId: string) {
  await assertNoteTargetExists(target)

  const [created] = await useDb()
    .insert(notes)
    .values({
      content,
      authorId,
      dealId: target.type === 'deal' ? target.id : null,
      contactId: target.type === 'contact' ? target.id : null,
      companyId: target.type === 'company' ? target.id : null,
    })
    .returning({ id: notes.id })

  const [note] = await selectNotes().where(eq(notes.id, created!.id))
  return note!
}

// ─── CRUD ───────────────────────────────────────────────────────────────────

/** Postgres: violación de índice único (p. ej. empresa con el mismo nombre). */
function isUniqueViolation(e: unknown) {
  const err = e as { code?: string, cause?: { code?: string } }
  return err?.code === '23505' || err?.cause?.code === '23505'
}

/** "acme.com" → "https://acme.com"; deja intactas las URLs con esquema. */
function normalizeWebsite(website: string | null | undefined) {
  if (!website) return website
  return /^https?:\/\//i.test(website) ? website : `https://${website}`
}

async function assertCompanyExists(id: string | null | undefined) {
  if (!id) return
  const [row] = await useDb().select({ id: companies.id }).from(companies).where(eq(companies.id, id))
  if (!row) notFound('Empresa', id)
}

async function assertContactExists(id: string | null | undefined) {
  if (!id) return
  const [row] = await useDb().select({ id: contacts.id }).from(contacts).where(eq(contacts.id, id))
  if (!row) notFound('Contacto', id)
}

// Empresas

export async function createCompany(input: CompanyInput) {
  try {
    const [company] = await useDb()
      .insert(companies)
      .values({ ...input, website: normalizeWebsite(input.website) })
      .returning()
    return company!
  } catch (e) {
    if (isUniqueViolation(e)) throw createError({ statusCode: 409, statusMessage: `Ya existe una empresa llamada "${input.name}"` })
    throw e
  }
}

export async function updateCompany(id: string, input: CompanyUpdateInput) {
  assertHasChanges(input)
  try {
    const [company] = await useDb()
      .update(companies)
      .set({ ...input, website: normalizeWebsite(input.website) })
      .where(eq(companies.id, id))
      .returning()
    if (!company) notFound('Empresa', id)
    return company
  } catch (e) {
    if (isUniqueViolation(e)) throw createError({ statusCode: 409, statusMessage: `Ya existe una empresa llamada "${input.name}"` })
    throw e
  }
}

/** Sus contactos quedan sin empresa (FK set null); sus notas se borran. */
export async function deleteCompany(id: string) {
  const [deleted] = await useDb().delete(companies).where(eq(companies.id, id)).returning({ id: companies.id })
  if (!deleted) notFound('Empresa', id)
}

// Contactos

export async function createContact(input: ContactInput) {
  await assertCompanyExists(input.companyId)
  const [contact] = await useDb().insert(contacts).values(input).returning()
  return contact!
}

/** PATCH sin campos: Drizzle fallaría con "No values to set" (500). */
function assertHasChanges(input: object) {
  if (Object.values(input).every((v) => v === undefined)) {
    throw createError({ statusCode: 400, statusMessage: 'No hay campos para actualizar' })
  }
}

export async function updateContact(id: string, input: ContactUpdateInput) {
  assertHasChanges(input)
  await assertCompanyExists(input.companyId)
  const [contact] = await useDb().update(contacts).set(input).where(eq(contacts.id, id)).returning()
  if (!contact) notFound('Contacto', id)
  return contact
}

/** Sus deals quedan sin contacto (FK set null); sus notas se borran. */
export async function deleteContact(id: string) {
  const [deleted] = await useDb().delete(contacts).where(eq(contacts.id, id)).returning({ id: contacts.id })
  if (!deleted) notFound('Contacto', id)
}

// Deals

/** Edita el deal. Si cambia de etapa, va al final de la nueva y queda en el historial. */
export async function updateDeal(id: string, input: DealUpdateInput, source: ActivitySource = 'ui') {
  return useDb().transaction(async (tx) => {
    const db = tx as unknown as ReturnType<typeof useDb>

    const [current] = await db
      .select({ deal: deals, stageName: stages.name })
      .from(deals)
      .innerJoin(stages, eq(deals.stageId, stages.id))
      .where(eq(deals.id, id))
    if (!current) notFound('Deal', id)

    await assertContactExists(input.contactId)

    let position: number | undefined
    let stageChange: string | undefined
    if (input.stageId && input.stageId !== current.deal.stageId) {
      const target = await assertStageExists(db, input.stageId)
      position = await nextPositionInStage(db, target.id)
      stageChange = `Etapa: ${current.stageName} → ${target.name}`
    }

    const [updated] = await db
      .update(deals)
      .set({ ...input, ...(position !== undefined && { position }) })
      .where(eq(deals.id, id))
      .returning()

    if (stageChange) {
      await db.insert(activities).values({
        dealId: id,
        type: source === 'mcp' ? 'mcp_action' : 'stage_change',
        content: stageChange,
      })
    }
    return updated!
  })
}

/** Borra el deal junto con sus actividades y notas (cascade). */
export async function deleteDeal(id: string) {
  const [deleted] = await useDb().delete(deals).where(eq(deals.id, id)).returning({ id: deals.id })
  if (!deleted) notFound('Deal', id)
}

/** Historial del deal, más reciente primero. */
export async function listActivities(dealId: string) {
  const [row] = await useDb().select({ id: deals.id }).from(deals).where(eq(deals.id, dealId))
  if (!row) notFound('Deal', dealId)
  return useDb()
    .select({ id: activities.id, type: activities.type, content: activities.content, createdAt: activities.createdAt })
    .from(activities)
    .where(eq(activities.dealId, dealId))
    .orderBy(desc(activities.createdAt))
}
