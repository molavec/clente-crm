import { and, eq, asc, desc, ilike, or, inArray, sql } from 'drizzle-orm'
import { DEFAULT_STAGES } from '../database/default-stages'
import { pipelines, stages, companies, contacts, deals, dealContacts, activities, notes, users, savedViews } from '../database/schema'
import type { ViewResource } from '../../shared/utils/filters'

const POSITION_GAP = 1000

type ActivitySource = 'ui' | 'mcp'

/**
 * Join al contacto principal de un deal: `.leftJoin(dealContacts, primaryLink)`
 * y luego contacts/companies. El contacto y la empresa "del deal" son los del principal.
 */
const primaryLink = and(eq(dealContacts.dealId, deals.id), eq(dealContacts.isPrimary, true))

/**
 * Probabilidad efectiva del deal: la editada a mano o, si es null, la de su etapa.
 * `probabilityInherited` indica que viene de la etapa (y cambia al moverlo).
 */
function withStageProbability<T extends { probability: number | null }>(deal: T, stageProbability: number) {
  return { ...deal, probability: deal.probability ?? stageProbability, probabilityInherited: deal.probability === null }
}

/** Ids de los deals en los que participa un contacto (sea o no el principal). */
function dealIdsOfContact(contactId: string) {
  return useDb().select({ id: dealContacts.dealId }).from(dealContacts).where(eq(dealContacts.contactId, contactId))
}

// ─── Pipelines y etapas ─────────────────────────────────────────────────────

/** Etapas en orden; sin pipelineId, las de todos los pipelines (en el orden de los pipelines). */
export async function listStages(pipelineId?: string) {
  const rows = await useDb()
    .select({ stage: stages })
    .from(stages)
    .innerJoin(pipelines, eq(stages.pipelineId, pipelines.id))
    .where(pipelineId ? eq(stages.pipelineId, pipelineId) : undefined)
    .orderBy(asc(pipelines.order), asc(stages.order))
  return rows.map(({ stage }) => ({ ...stage, outcome: stage.outcome as StageOutcome }))
}

/** Tablero de un pipeline (o de todos): sus etapas con los deals de cada una. */
export async function getBoardData(pipelineId?: string) {
  const db = useDb()
  const boardStages = await listStages(pipelineId)
  if (boardStages.length === 0) return []
  const rows = await db
    .select({ deal: deals, contact: contacts, company: companies })
    .from(deals)
    .leftJoin(dealContacts, primaryLink)
    .leftJoin(contacts, eq(dealContacts.contactId, contacts.id))
    .leftJoin(companies, eq(contacts.companyId, companies.id))
    .where(inArray(deals.stageId, boardStages.map((s) => s.id)))
    .orderBy(asc(deals.position))

  return boardStages.map((stage) => ({
    ...stage,
    deals: rows
      .filter((row) => row.deal.stageId === stage.id)
      .map((row) => ({ ...withStageProbability(row.deal, stage.probability), contact: row.contact, company: row.company })),
  }))
}

/**
 * Pipelines en orden, con la cantidad de deals de cada uno y las cifras de los
 * abiertos (los de etapas sin outcome) y los ganados.
 */
export async function listPipelines() {
  return useDb()
    .select({
      id: pipelines.id,
      name: pipelines.name,
      order: pipelines.order,
      dealCount: sql<number>`count(${deals.id})::int`,
      openCount: sql<number>`(count(${deals.id}) filter (where ${stages.outcome} is null))::int`,
      // float8 y no int: la suma puede pasar el máximo de int4 (y bigint llega como string)
      openValue: sql<number>`coalesce(sum(${deals.value}) filter (where ${stages.outcome} is null), 0)::float8`,
      wonCount: sql<number>`(count(${deals.id}) filter (where ${stages.outcome} = 'won'))::int`,
    })
    .from(pipelines)
    .leftJoin(stages, eq(stages.pipelineId, pipelines.id))
    .leftJoin(deals, eq(deals.stageId, stages.id))
    .groupBy(pipelines.id)
    .orderBy(asc(pipelines.order))
}

/** Un pipeline con sus etapas en orden y la cantidad de deals de cada etapa. */
export async function getPipeline(id: string) {
  const db = useDb()
  const [pipeline] = await db.select().from(pipelines).where(eq(pipelines.id, id))
  if (!pipeline) notFound('Pipeline', id)
  const rows = await db
    .select({ stage: stages, dealCount: sql<number>`count(${deals.id})::int` })
    .from(stages)
    .leftJoin(deals, eq(deals.stageId, stages.id))
    .where(eq(stages.pipelineId, id))
    .groupBy(stages.id)
    .orderBy(asc(stages.order))
  return {
    ...pipeline,
    stages: rows.map(({ stage, dealCount }) => ({ ...stage, outcome: stage.outcome as StageOutcome, dealCount })),
  }
}

/** Crea un pipeline al final, con las etapas por defecto. Sin nombre: "Nuevo pipeline" (numerado si se repite). */
export async function createPipeline(name?: string) {
  const id = await useDb().transaction(async (tx) => {
    const db = tx as unknown as ReturnType<typeof useDb>
    const existing = await db.select({ name: pipelines.name, order: pipelines.order }).from(pipelines)
    const taken = new Set(existing.map((p) => p.name.toLowerCase()))
    let finalName = name ?? 'Nuevo pipeline'
    for (let n = 2; !name && taken.has(finalName.toLowerCase()); n++) finalName = `Nuevo pipeline ${n}`
    const order = Math.max(0, ...existing.map((p) => p.order)) + 1

    const [pipeline] = await db.insert(pipelines).values({ name: finalName, order }).returning({ id: pipelines.id })
    await db.insert(stages).values(DEFAULT_STAGES.map((stage) => ({ ...stage, pipelineId: pipeline!.id })))
    return pipeline!.id
  })
  return getPipeline(id)
}

export async function updatePipeline(id: string, input: { name: string }) {
  const [pipeline] = await useDb().update(pipelines).set(input).where(eq(pipelines.id, id)).returning()
  if (!pipeline) notFound('Pipeline', id)
  return pipeline
}

/** Solo si no tiene deals y no es el último pipeline; sus etapas se borran con él. */
export async function deletePipeline(id: string) {
  const all = await listPipelines()
  const pipeline = all.find((p) => p.id === id)
  if (!pipeline) notFound('Pipeline', id)
  if (all.length === 1) throw createError({ statusCode: 409, statusMessage: 'Debe quedar al menos un pipeline' })
  if (pipeline.dealCount > 0) {
    throw createError({ statusCode: 409, statusMessage: `"${pipeline.name}" tiene ${pipeline.dealCount} deal(s): muévelos o elimínalos antes` })
  }
  await useDb().delete(pipelines).where(eq(pipelines.id, id))
}

/** Reescribe el orden: las etapas abiertas en el orden dado y las de cierre siempre al final. */
async function writeStageOrder(db: ReturnType<typeof useDb>, openIds: string[], closingIds: string[]) {
  const ids = [...openIds, ...closingIds]
  for (const [i, stageId] of ids.entries()) {
    await db.update(stages).set({ order: i + 1 }).where(eq(stages.id, stageId))
  }
}

/** Agrega una etapa abierta después de las demás abiertas (antes de Ganado/Perdido). */
export async function createStage(pipelineId: string, input: StageInput) {
  await useDb().transaction(async (tx) => {
    const db = tx as unknown as ReturnType<typeof useDb>
    const { stages: current } = await getPipeline(pipelineId)
    const [created] = await db.insert(stages).values({ ...input, pipelineId, order: 0 }).returning({ id: stages.id })
    const open = current.filter((s) => !s.outcome).map((s) => s.id)
    const closing = current.filter((s) => s.outcome).map((s) => s.id)
    await writeStageOrder(db, [...open, created!.id], closing)
  })
  return getPipeline(pipelineId)
}

/** La probabilidad de Ganado (100) y Perdido (0) es fija. */
export async function updateStage(id: string, input: StageUpdateInput) {
  assertHasChanges(input)
  if (input.probability !== undefined) {
    const current = await assertStageExists(useDb(), id)
    if (current.outcome) throw createError({ statusCode: 409, statusMessage: 'La probabilidad de Ganado (100%) y Perdido (0%) es fija' })
  }
  const [stage] = await useDb().update(stages).set(input).where(eq(stages.id, id)).returning()
  if (!stage) notFound('Etapa', id)
  return stage
}

/** No se borran las etapas de cierre, las que tienen deals ni la última etapa abierta. */
export async function deleteStage(id: string) {
  const [stage] = await useDb().select().from(stages).where(eq(stages.id, id))
  if (!stage) notFound('Etapa', id)
  const { stages: siblings } = await getPipeline(stage.pipelineId)
  const current = siblings.find((s) => s.id === id)!
  if (stage.outcome) throw createError({ statusCode: 409, statusMessage: 'Las etapas de cierre (Ganado/Perdido) no se pueden eliminar' })
  if (current.dealCount > 0) {
    throw createError({ statusCode: 409, statusMessage: `"${stage.name}" tiene ${current.dealCount} deal(s): muévelos antes de eliminarla` })
  }
  if (siblings.filter((s) => !s.outcome).length === 1) {
    throw createError({ statusCode: 409, statusMessage: 'El pipeline necesita al menos una etapa abierta' })
  }
  await useDb().delete(stages).where(eq(stages.id, id))
}

/** Nuevo orden de las etapas abiertas (deben venir todas, sin las de cierre). */
export async function reorderStages(pipelineId: string, stageIds: string[]) {
  const { stages: current } = await getPipeline(pipelineId)
  const open = current.filter((s) => !s.outcome).map((s) => s.id)
  const sameSet = stageIds.length === open.length && new Set(stageIds).size === open.length && stageIds.every((id) => open.includes(id))
  if (!sameSet) {
    throw createError({ statusCode: 400, statusMessage: 'El orden debe incluir todas las etapas abiertas del pipeline y solo ellas' })
  }
  await useDb().transaction(async (tx) => {
    await writeStageOrder(tx as unknown as ReturnType<typeof useDb>, stageIds, current.filter((s) => s.outcome).map((s) => s.id))
  })
  return getPipeline(pipelineId)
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

/**
 * `ownerId`: responsable del deal (en la UI, el usuario actual; por MCP, ninguno).
 * Sin probabilidad indicada, el deal hereda la de su etapa (se guarda null).
 */
export async function createDeal(input: CreateDealInput, source: ActivitySource = 'ui', ownerId: string | null = null) {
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
        ownerId,
        probability: input.probability ?? null,
        expectedCloseDate: input.expectedCloseDate ?? null,
        source: input.source ?? null,
        tags: input.tags ?? [],
        position: await nextPositionInStage(db, input.stageId),
      })
      .returning()

    if (contactId) {
      await db.insert(dealContacts).values({ dealId: deal!.id, contactId, isPrimary: true })
    }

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
      .set({ stageId: target.id, position })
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
      role: contacts.role,
      createdAt: contacts.createdAt,
      company: { id: companies.id, name: companies.name },
      dealCount: sql<number>`count(${dealContacts.dealId})::int`,
    })
    .from(contacts)
    .leftJoin(companies, eq(contacts.companyId, companies.id))
    .leftJoin(dealContacts, eq(dealContacts.contactId, contacts.id))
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
      size: companies.size,
      email: companies.email,
      phone: companies.phone,
      createdAt: companies.createdAt,
      contactCount: sql<number>`count(distinct ${contacts.id})::int`,
      // distinct: un deal puede tener varios contactos de la misma empresa
      dealCount: sql<number>`count(distinct ${dealContacts.dealId})::int`,
    })
    .from(companies)
    .leftJoin(contacts, eq(contacts.companyId, companies.id))
    .leftJoin(dealContacts, eq(dealContacts.contactId, contacts.id))
    .groupBy(companies.id)
    .orderBy(asc(companies.name))
}

// ─── Detalle ────────────────────────────────────────────────────────────────

function notFound(what: string, id: string): never {
  throw createError({ statusCode: 404, statusMessage: `${what} no encontrado: ${id}` })
}

export async function getDeal(id: string) {
  const db = useDb()
  const [row] = await db
    .select({
      deal: deals,
      stage: { id: stages.id, name: stages.name, outcome: sql<StageOutcome>`${stages.outcome}` },
      stageProbability: stages.probability,
      pipeline: { id: pipelines.id, name: pipelines.name },
      contact: contacts,
      company: companies,
      owner: { id: users.id, name: users.name },
    })
    .from(deals)
    .innerJoin(stages, eq(deals.stageId, stages.id))
    .innerJoin(pipelines, eq(stages.pipelineId, pipelines.id))
    .leftJoin(dealContacts, primaryLink)
    .leftJoin(contacts, eq(dealContacts.contactId, contacts.id))
    .leftJoin(companies, eq(contacts.companyId, companies.id))
    .leftJoin(users, eq(deals.ownerId, users.id))
    .where(eq(deals.id, id))
  if (!row) notFound('Deal', id)

  // Todos los contactos del deal: el principal primero, luego por antigüedad
  const participants = await db
    .select({
      contact: contacts,
      isPrimary: dealContacts.isPrimary,
      company: { id: companies.id, name: companies.name },
    })
    .from(dealContacts)
    .innerJoin(contacts, eq(dealContacts.contactId, contacts.id))
    .leftJoin(companies, eq(contacts.companyId, companies.id))
    .where(eq(dealContacts.dealId, id))
    .orderBy(desc(dealContacts.isPrimary), asc(dealContacts.createdAt))

  return {
    ...withStageProbability(row.deal, row.stageProbability),
    stage: row.stage,
    pipeline: row.pipeline,
    contact: row.contact,
    company: row.company,
    owner: row.owner,
    contacts: participants.map((p) => ({ ...p.contact, isPrimary: p.isPrimary, company: p.company })),
  }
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
      stage: { id: stages.id, name: stages.name, outcome: sql<StageOutcome>`${stages.outcome}` },
    })
    .from(deals)
    .innerJoin(stages, eq(deals.stageId, stages.id))
    .where(inArray(deals.id, dealIdsOfContact(id)))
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
      dealCount: sql<number>`count(${dealContacts.dealId})::int`,
    })
    .from(contacts)
    .leftJoin(dealContacts, eq(dealContacts.contactId, contacts.id))
    .where(eq(contacts.companyId, id))
    .groupBy(contacts.id)
    .orderBy(asc(contacts.name))

  // Deals de la empresa: aquellos en que participa alguno de sus contactos
  // (un deal no tiene empresa propia). Cada deal una vez, con su contacto principal.
  const companyDealIds = db
    .selectDistinct({ id: dealContacts.dealId })
    .from(dealContacts)
    .innerJoin(contacts, eq(dealContacts.contactId, contacts.id))
    .where(eq(contacts.companyId, id))
  const companyDeals = await db
    .select({
      id: deals.id,
      title: deals.title,
      value: deals.value,
      stage: { id: stages.id, name: stages.name, outcome: sql<StageOutcome>`${stages.outcome}` },
      contact: { id: contacts.id, name: contacts.name },
    })
    .from(deals)
    .innerJoin(stages, eq(deals.stageId, stages.id))
    .leftJoin(dealContacts, primaryLink)
    .leftJoin(contacts, eq(dealContacts.contactId, contacts.id))
    .where(inArray(deals.id, companyDealIds))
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
      inArray(notes.dealId, dealIdsOfContact(target.id)),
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

/** El responsable de un deal debe ser una persona, no un usuario de sistema. */
async function assertOwnerIsPerson(id: string | null | undefined) {
  if (!id) return
  const [row] = await useDb().select({ isSystem: users.isSystem }).from(users).where(eq(users.id, id))
  if (!row) notFound('Usuario', id)
  if (row.isSystem) throw createError({ statusCode: 400, statusMessage: 'El responsable debe ser una persona' })
}

/** Usuarios que pueden ser responsables (personas, sin los de sistema). */
export async function listUsers() {
  return useDb()
    .select({ id: users.id, name: users.name })
    .from(users)
    .where(eq(users.isSystem, false))
    .orderBy(asc(users.name))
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

/**
 * Deja de participar en sus deals (cascade) y sus notas se borran. En los deals
 * donde era el principal, asciende al siguiente contacto.
 */
export async function deleteContact(id: string) {
  return useDb().transaction(async (tx) => {
    const db = tx as unknown as ReturnType<typeof useDb>
    const wasPrimaryIn = await db
      .select({ dealId: dealContacts.dealId })
      .from(dealContacts)
      .where(and(eq(dealContacts.contactId, id), eq(dealContacts.isPrimary, true)))
    const [deleted] = await db.delete(contacts).where(eq(contacts.id, id)).returning({ id: contacts.id })
    if (!deleted) notFound('Contacto', id)
    for (const { dealId } of wasPrimaryIn) await promoteOldestContact(db, dealId)
  })
}

// Contactos de un deal

/** Marca como principal al contacto más antiguo del deal (si queda alguno). */
async function promoteOldestContact(db: ReturnType<typeof useDb>, dealId: string) {
  const [next] = await db
    .select({ contactId: dealContacts.contactId })
    .from(dealContacts)
    .where(eq(dealContacts.dealId, dealId))
    .orderBy(asc(dealContacts.createdAt))
    .limit(1)
  if (!next) return
  await db
    .update(dealContacts)
    .set({ isPrimary: true })
    .where(and(eq(dealContacts.dealId, dealId), eq(dealContacts.contactId, next.contactId)))
}

async function assertDealExists(db: ReturnType<typeof useDb>, id: string) {
  const [row] = await db.select({ id: deals.id }).from(deals).where(eq(deals.id, id))
  if (!row) notFound('Deal', id)
}

/** Suma un contacto al deal; si es el primero, queda como principal. Si ya participa, no hace nada. */
export async function addDealContact(dealId: string, contactId: string) {
  return useDb().transaction(async (tx) => {
    const db = tx as unknown as ReturnType<typeof useDb>
    await assertDealExists(db, dealId)
    await assertContactExists(contactId)
    const [{ count } = { count: 0 }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(dealContacts)
      .where(eq(dealContacts.dealId, dealId))
    await db
      .insert(dealContacts)
      .values({ dealId, contactId, isPrimary: count === 0 })
      .onConflictDoNothing()
  })
}

/** Quita un contacto del deal; si era el principal, asciende al más antiguo de los que quedan. */
export async function removeDealContact(dealId: string, contactId: string) {
  return useDb().transaction(async (tx) => {
    const db = tx as unknown as ReturnType<typeof useDb>
    const [removed] = await db
      .delete(dealContacts)
      .where(and(eq(dealContacts.dealId, dealId), eq(dealContacts.contactId, contactId)))
      .returning({ isPrimary: dealContacts.isPrimary })
    if (!removed) throw createError({ statusCode: 404, statusMessage: 'El contacto no participa en este deal' })
    if (removed.isPrimary) await promoteOldestContact(db, dealId)
  })
}

/** Deja a este contacto como el principal del deal (y desmarca al anterior). */
export async function setPrimaryDealContact(dealId: string, contactId: string) {
  return useDb().transaction(async (tx) => {
    const db = tx as unknown as ReturnType<typeof useDb>
    const [link] = await db
      .select({ isPrimary: dealContacts.isPrimary })
      .from(dealContacts)
      .where(and(eq(dealContacts.dealId, dealId), eq(dealContacts.contactId, contactId)))
    if (!link) throw createError({ statusCode: 404, statusMessage: 'El contacto no participa en este deal' })
    if (link.isPrimary) return
    // Primero desmarcar: el índice único admite un solo principal por deal
    await db.update(dealContacts).set({ isPrimary: false })
      .where(and(eq(dealContacts.dealId, dealId), eq(dealContacts.isPrimary, true)))
    await db.update(dealContacts).set({ isPrimary: true })
      .where(and(eq(dealContacts.dealId, dealId), eq(dealContacts.contactId, contactId)))
  })
}

// Deals

/** Edita el deal. Si cambia de etapa, va al final de la nueva y queda en el historial. */
export async function updateDeal(id: string, input: DealUpdateInput, source: ActivitySource = 'ui') {
  assertHasChanges(input)
  return useDb().transaction(async (tx) => {
    const db = tx as unknown as ReturnType<typeof useDb>

    const [current] = await db
      .select({ deal: deals, stageName: stages.name })
      .from(deals)
      .innerJoin(stages, eq(deals.stageId, stages.id))
      .where(eq(deals.id, id))
    if (!current) notFound('Deal', id)

    await assertOwnerIsPerson(input.ownerId)

    let position: number | undefined
    let stageChange: string | undefined
    if (input.stageId && input.stageId !== current.deal.stageId) {
      const target = await assertStageExists(db, input.stageId)
      position = await nextPositionInStage(db, target.id)
      stageChange = `Etapa: ${current.stageName} → ${target.name}`
    }

    const [updated] = await db
      .update(deals)
      // Drizzle omite las claves undefined (position solo si cambia de etapa)
      .set({ ...input, position })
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

// ─── Vistas guardadas ───────────────────────────────────────────────────────

const viewColumns = {
  id: savedViews.id,
  resource: savedViews.resource,
  name: savedViews.name,
  filters: savedViews.filters,
}

/** Vistas propias del usuario (de todos los listados), en orden de creación. */
export async function listViews(userId: string) {
  const rows = await useDb()
    .select(viewColumns)
    .from(savedViews)
    .where(eq(savedViews.userId, userId))
    .orderBy(asc(savedViews.createdAt))
  return rows.map((v) => ({ ...v, resource: v.resource as ViewResource, builtIn: false as const }))
}

export async function createView(userId: string, input: ViewCreateInput) {
  const [view] = await useDb().insert(savedViews).values({ userId, ...input }).returning(viewColumns)
  return { ...view!, resource: view!.resource as ViewResource, builtIn: false as const }
}

/** Solo el dueño la edita; las reglas se validan contra el listado de la vista. */
export async function updateView(userId: string, id: string, input: ViewUpdateInput) {
  const db = useDb()
  const [current] = await db.select(viewColumns).from(savedViews).where(and(eq(savedViews.id, id), eq(savedViews.userId, userId)))
  if (!current) notFound('Vista', id)
  if (input.filters) {
    const issues = viewRuleIssues(current.resource as ViewResource, input.filters)
    if (issues.length) throw createError({ statusCode: 400, statusMessage: issues[0]!.message, data: { issues } })
  }
  const [view] = await db.update(savedViews).set(input).where(eq(savedViews.id, id)).returning(viewColumns)
  return { ...view!, resource: view!.resource as ViewResource, builtIn: false as const }
}

export async function deleteView(userId: string, id: string) {
  const [deleted] = await useDb()
    .delete(savedViews)
    .where(and(eq(savedViews.id, id), eq(savedViews.userId, userId)))
    .returning({ id: savedViews.id })
  if (!deleted) notFound('Vista', id)
}
