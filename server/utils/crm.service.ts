import { eq, asc, ilike, or, inArray, sql } from 'drizzle-orm'
import { stages, companies, contacts, deals, activities } from '../database/schema'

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
        .values({ name: input.contactName, email: input.contactEmail, companyId })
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
