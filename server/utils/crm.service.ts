import { and, eq, asc, desc, ilike, or, inArray, isNull, sql, type SQL } from 'drizzle-orm'
import { alias, type PgTable } from 'drizzle-orm/pg-core'
import { pipelines, stages, companies, contacts, deals, dealContacts, activities, notes, users, savedViews } from '../database/schema'

const POSITION_GAP = 1000

type ActivitySource = 'ui' | 'mcp'

/** Conexión o transacción: los helpers reciben `db` y sirven dentro y fuera de una transacción. */
type Db = ReturnType<typeof useDb>

/** Transacción con el mismo tipo que useDb() (Drizzle tipa la transacción aparte). */
const withTx = <T>(fn: (db: Db) => Promise<T>) => useDb().transaction((tx) => fn(tx as unknown as Db))

// ─── Errores y comprobaciones ───────────────────────────────────────────────

/** `what` con artículo: "el deal", "la etapa"... */
function notFound(what: string, id: string): never {
  throw createError({ statusCode: 404, statusMessage: `No existe ${what}: ${id}` })
}

function conflict(message: string): never {
  throw createError({ statusCode: 409, statusMessage: message })
}

/** Tablas que se comprueban por id, con su nombre para el 404. */
const ENTITY_LABEL = new Map<typeof deals | typeof contacts | typeof companies, string>([
  [deals, 'el deal'],
  [contacts, 'el contacto'],
  [companies, 'la empresa'],
])

async function assertExists(db: Db, table: typeof deals | typeof contacts | typeof companies, id: string) {
  const [row] = await db.select({ id: table.id }).from(table).where(eq(table.id, id))
  if (!row) notFound(ENTITY_LABEL.get(table)!, id)
}

/** Devuelve la etapa (con su outcome y probabilidad). */
async function assertStageExists(db: Db, stageId: string) {
  const [stage] = await db.select().from(stages).where(eq(stages.id, stageId))
  if (!stage) notFound('la etapa', stageId)
  return stage
}

/** PATCH sin campos: Drizzle fallaría con "No values to set" (500). */
function assertHasChanges(input: object) {
  if (Object.values(input).every((v) => v === undefined)) {
    throw createError({ statusCode: 400, statusMessage: 'No hay campos para actualizar' })
  }
}

// ─── Selects y actividad compartidos ────────────────────────────────────────

const stageRefColumns = { id: stages.id, name: stages.name, outcome: stages.outcome }
const companyRefColumns = { id: companies.id, name: companies.name }

/**
 * Registra en el historial del deal; lo hecho por MCP queda siempre como mcp_action.
 * `authorId` es quien hizo la acción (null en las automáticas sin usuario).
 */
const logActivity = (
  db: Db,
  dealId: string,
  source: ActivitySource,
  type: Exclude<ActivityType, 'mcp_action'>,
  content: string,
  authorId: string | null = null,
) => db.insert(activities).values({ dealId, type: source === 'mcp' ? 'mcp_action' : type, content, authorId })

/** El deal con el nombre de su etapa (para el texto del cambio de etapa). */
async function getDealWithStageName(db: Db, id: string) {
  const [current] = await db
    .select({ deal: deals, stageName: stages.name })
    .from(deals)
    .innerJoin(stages, eq(deals.stageId, stages.id))
    .where(eq(deals.id, id))
  if (!current) notFound('el deal', id)
  return current
}

const stageChangeText = (from: string, to: string) => `Etapa: ${from} → ${to}`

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
  return rows.map(({ stage }) => stage)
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

  return boardStages.map((stage) => {
    const stageRef = { id: stage.id, name: stage.name, outcome: stage.outcome }
    return {
      ...stage,
      deals: rows
        .filter((row) => row.deal.stageId === stage.id)
        .map((row) => ({ ...withStageProbability(row.deal, stage.probability), stage: stageRef, contact: row.contact, company: row.company })),
    }
  })
}

/**
 * Orígenes de lead para sugerir: los que ya usan los deals (del más frecuente al menos) y, después, los
 * iniciales que aún no se usan. Las claves antiguas se muestran con su nombre y no se repiten por mayúsculas.
 */
export async function listDealSources() {
  const rows = await useDb()
    .select({ source: deals.source, total: sql<number>`count(*)::int` })
    .from(deals)
    .where(sql`${deals.source} is not null and ${deals.source} <> ''`)
    .groupBy(deals.source)
    .orderBy(desc(sql`count(*)`), asc(deals.source))

  const seen = new Set<string>()
  const result: string[] = []
  for (const text of [...rows.map((r) => optionLabel(DEAL_SOURCES, r.source)!), ...Object.values(DEAL_SOURCES)]) {
    const key = normalizeText(text)
    if (seen.has(key)) continue
    seen.add(key)
    result.push(text)
  }
  return result
}

/**
 * Todos los deals en forma liviana (título, valor, etapa y contacto principal),
 * para elegir uno: en el orden de los pipelines y sus etapas.
 */
export async function listDealOptions() {
  return useDb()
    .select({
      id: deals.id,
      title: deals.title,
      value: deals.value,
      stage: stageRefColumns,
      contact: { id: contacts.id, name: contacts.name },
    })
    .from(deals)
    .innerJoin(stages, eq(deals.stageId, stages.id))
    .innerJoin(pipelines, eq(stages.pipelineId, pipelines.id))
    .leftJoin(dealContacts, primaryLink)
    .leftJoin(contacts, eq(dealContacts.contactId, contacts.id))
    .orderBy(asc(pipelines.order), asc(stages.order), asc(deals.position))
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
  if (!pipeline) notFound('el pipeline', id)
  const rows = await db
    .select({ stage: stages, dealCount: sql<number>`count(${deals.id})::int` })
    .from(stages)
    .leftJoin(deals, eq(deals.stageId, stages.id))
    .where(eq(stages.pipelineId, id))
    .groupBy(stages.id)
    .orderBy(asc(stages.order))
  return {
    ...pipeline,
    stages: rows.map(({ stage, dealCount }) => ({ ...stage, dealCount })),
  }
}

/** Crea un pipeline al final, con las etapas por defecto. Sin nombre: "Nuevo pipeline" (numerado si se repite). */
export async function createPipeline(name?: string) {
  const newStages = await getNewPipelineStages()
  const id = await withTx(async (db) => {
    const existing = await db.select({ name: pipelines.name, order: pipelines.order }).from(pipelines)
    const taken = new Set(existing.map((p) => p.name.toLowerCase()))
    let finalName = name ?? 'Nuevo pipeline'
    for (let n = 2; !name && taken.has(finalName.toLowerCase()); n++) finalName = `Nuevo pipeline ${n}`
    const order = Math.max(0, ...existing.map((p) => p.order)) + 1

    const [pipeline] = await db.insert(pipelines).values({ name: finalName, order }).returning({ id: pipelines.id })
    await db.insert(stages).values(newStages.map((stage) => ({ ...stage, pipelineId: pipeline!.id })))
    return pipeline!.id
  })
  return getPipeline(id)
}

export async function updatePipeline(id: string, input: { name: string }) {
  const [pipeline] = await useDb().update(pipelines).set(input).where(eq(pipelines.id, id)).returning()
  if (!pipeline) notFound('el pipeline', id)
  return pipeline
}

/** count(*) con filtro. */
async function countRows(db: Db, table: PgTable, where?: SQL) {
  const [row] = await db.select({ n: sql<number>`count(*)::int` }).from(table).where(where)
  return row!.n
}

/** Solo si no tiene deals y no es el último pipeline; sus etapas se borran con él. */
export async function deletePipeline(id: string) {
  const db = useDb()
  const [pipeline] = await db.select({ name: pipelines.name }).from(pipelines).where(eq(pipelines.id, id))
  if (!pipeline) notFound('el pipeline', id)
  const [pipelineCount, dealCount] = await Promise.all([
    countRows(db, pipelines),
    countRows(db, deals, inArray(deals.stageId, db.select({ id: stages.id }).from(stages).where(eq(stages.pipelineId, id)))),
  ])
  if (pipelineCount === 1) conflict('Debe quedar al menos un pipeline')
  if (dealCount > 0) conflict(`"${pipeline.name}" tiene ${dealCount} deal(s): muévelos o elimínalos antes`)
  await db.delete(pipelines).where(eq(pipelines.id, id))
}

/**
 * Reescribe el orden de las etapas de un pipeline en un solo UPDATE: las abiertas
 * en el orden dado y las de cierre (de `current`) siempre al final.
 */
async function writeStageOrder(db: Db, openIds: string[], current: { id: string, outcome: string | null }[]) {
  const ids = [...openIds, ...current.filter((s) => s.outcome).map((s) => s.id)]
  const list = sql.join(ids.map((id) => sql`${id}::uuid`), sql`, `)
  await db.update(stages).set({ order: sql`array_position(array[${list}], ${stages.id})` }).where(inArray(stages.id, ids))
}

const openStageIds = (current: { id: string, outcome: string | null }[]) => current.filter((s) => !s.outcome).map((s) => s.id)

/** Agrega una etapa abierta después de las demás abiertas (antes de Ganado/Perdido). */
export async function createStage(pipelineId: string, input: StageInput) {
  const { stages: current } = await getPipeline(pipelineId)
  await withTx(async (db) => {
    const [created] = await db.insert(stages).values({ ...input, pipelineId, order: 0 }).returning({ id: stages.id })
    await writeStageOrder(db, [...openStageIds(current), created!.id], current)
  })
  return getPipeline(pipelineId)
}

/** La probabilidad de Ganado (100) y Perdido (0) es fija. */
export async function updateStage(id: string, input: StageUpdateInput) {
  assertHasChanges(input)
  const db = useDb()
  if (input.probability !== undefined) {
    const current = await assertStageExists(db, id)
    if (current.outcome) conflict('La probabilidad de Ganado (100%) y Perdido (0%) es fija')
  }
  const [stage] = await db.update(stages).set(input).where(eq(stages.id, id)).returning()
  if (!stage) notFound('la etapa', id)
  return stage
}

/** No se borran las etapas de cierre, las que tienen deals ni la última etapa abierta. */
export async function deleteStage(id: string) {
  const db = useDb()
  const stage = await assertStageExists(db, id)
  if (stage.outcome) conflict('Las etapas de cierre (Ganado/Perdido) no se pueden eliminar')
  const [dealCount, openCount] = await Promise.all([
    countRows(db, deals, eq(deals.stageId, id)),
    countRows(db, stages, and(eq(stages.pipelineId, stage.pipelineId), isNull(stages.outcome))),
  ])
  if (dealCount > 0) conflict(`"${stage.name}" tiene ${dealCount} deal(s): muévelos antes de eliminarla`)
  if (openCount === 1) conflict('El pipeline necesita al menos una etapa abierta')
  await db.delete(stages).where(eq(stages.id, id))
}

/** Nuevo orden de las etapas abiertas (deben venir todas, sin las de cierre). */
export async function reorderStages(pipelineId: string, stageIds: string[]) {
  const { stages: current } = await getPipeline(pipelineId)
  const open = openStageIds(current)
  const sameSet = stageIds.length === open.length && new Set(stageIds).size === open.length && stageIds.every((id) => open.includes(id))
  if (!sameSet) {
    throw createError({ statusCode: 400, statusMessage: 'El orden debe incluir todas las etapas abiertas del pipeline y solo ellas' })
  }
  await writeStageOrder(useDb(), stageIds, current)
  return getPipeline(pipelineId)
}

/** Posición al final de una etapa: max(position) + GAP. */
async function nextPositionInStage(db: Db, stageId: string) {
  const [row] = await db
    .select({ max: sql<number | null>`max(${deals.position})` })
    .from(deals)
    .where(eq(deals.stageId, stageId))
  return (row?.max ?? 0) + POSITION_GAP
}

/**
 * Busca la empresa por nombre sin distinguir mayúsculas; si no existe, la crea.
 * El índice único sobre lower(name) evita duplicados si dos peticiones compiten:
 * la que pierde no inserta (onConflictDoNothing) y vuelve a buscar.
 */
async function findOrCreateCompany(tx: Db, name: string) {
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
  return withTx(async (db) => {
    await assertStageExists(db, input.stageId)

    let contactId: string | null = input.contactId ?? null

    if (contactId) {
      await assertExists(db, contacts, contactId)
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

    await logActivity(db, deal!.id, source, 'note', source === 'mcp' ? 'Oportunidad creada por agente MCP' : 'Oportunidad creada')

    return deal!
  })
}

export async function moveDeal(input: MoveDealInput, source: ActivitySource = 'ui') {
  return withTx(async (db) => {
    const current = await getDealWithStageName(db, input.dealId)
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
      if (stageChanged) parts.push(stageChangeText(current.stageName, target.name))
      if (input.note) parts.push(input.note)
      await logActivity(db, input.dealId, source, stageChanged ? 'stage_change' : 'note', parts.join(' · '))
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
      company: companyRefColumns,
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

/** El deal y sus contactos se consultan en paralelo; el 404 se decide al final. */
export async function getDeal(id: string) {
  const db = useDb()
  const [[row], participants] = await Promise.all([
    db.select({
      deal: deals,
      stage: stageRefColumns,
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
      .where(eq(deals.id, id)),
    // Todos los contactos del deal: el principal primero, luego por antigüedad
    db.select({ contact: contacts, isPrimary: dealContacts.isPrimary, company: companyRefColumns })
      .from(dealContacts)
      .innerJoin(contacts, eq(dealContacts.contactId, contacts.id))
      .leftJoin(companies, eq(contacts.companyId, companies.id))
      .where(eq(dealContacts.dealId, id))
      .orderBy(desc(dealContacts.isPrimary), asc(dealContacts.createdAt)),
  ])
  if (!row) notFound('el deal', id)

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
  const [[row], contactDeals] = await Promise.all([
    db.select({ contact: contacts, company: companies })
      .from(contacts)
      .leftJoin(companies, eq(contacts.companyId, companies.id))
      .where(eq(contacts.id, id)),
    db.select({ id: deals.id, title: deals.title, value: deals.value, stage: stageRefColumns })
      .from(deals)
      .innerJoin(stages, eq(deals.stageId, stages.id))
      .where(inArray(deals.id, dealIdsOfContact(id)))
      .orderBy(asc(stages.order), asc(deals.position)),
  ])
  if (!row) notFound('el contacto', id)

  return { ...row.contact, company: row.company, deals: contactDeals }
}

export async function getCompany(id: string) {
  const db = useDb()
  // Deals de la empresa: aquellos en que participa alguno de sus contactos
  // (un deal no tiene empresa propia). Cada deal una vez, con su contacto principal.
  const companyDealIds = db
    .selectDistinct({ id: dealContacts.dealId })
    .from(dealContacts)
    .innerJoin(contacts, eq(dealContacts.contactId, contacts.id))
    .where(eq(contacts.companyId, id))

  const [[company], companyContacts, companyDeals] = await Promise.all([
    db.select().from(companies).where(eq(companies.id, id)),
    db.select({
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
      .orderBy(asc(contacts.name)),
    db.select({
      id: deals.id,
      title: deals.title,
      value: deals.value,
      stage: stageRefColumns,
      contact: { id: contacts.id, name: contacts.name },
    })
      .from(deals)
      .innerJoin(stages, eq(deals.stageId, stages.id))
      .leftJoin(dealContacts, primaryLink)
      .leftJoin(contacts, eq(dealContacts.contactId, contacts.id))
      .where(inArray(deals.id, companyDealIds))
      .orderBy(asc(stages.order), asc(deals.position)),
  ])
  if (!company) notFound('la empresa', id)

  return { ...company, contacts: companyContacts, deals: companyDeals }
}

// ─── Notas ──────────────────────────────────────────────────────────────────

const NOTE_TARGET_TABLE = { deal: deals, contact: contacts, company: companies } as const

const assertNoteTargetExists = ({ type, id }: NoteTarget) => assertExists(useDb(), NOTE_TARGET_TABLE[type], id)

const noteEditor = alias(users, 'note_editor')

/** Select base: nota + autor + quién la editó + deal de origen (para mostrar de qué deal viene). */
function selectNotes() {
  return useDb()
    .select({
      id: notes.id,
      content: notes.content,
      createdAt: notes.createdAt,
      updatedAt: notes.updatedAt,
      author: { id: users.id, name: users.name, isSystem: users.isSystem },
      editor: { id: noteEditor.id, name: noteEditor.name },
      deal: { id: deals.id, title: deals.title },
    })
    .from(notes)
    .innerJoin(users, eq(notes.authorId, users.id))
    .leftJoin(noteEditor, eq(notes.updatedBy, noteEditor.id))
    .leftJoin(deals, eq(notes.dealId, deals.id))
}

type NoteRow = Awaited<ReturnType<typeof selectNotes>>[number]

/** Forma pública de la nota: `updatedBy` (quién la editó) en vez del join y sus adjuntos. */
const toNote = ({ editor, ...note }: NoteRow, attachments: NoteAttachment[]) => ({
  ...note,
  updatedBy: editor?.id ? editor : null,
  attachments,
})

/** Recorte del texto de la nota para el historial: una línea, hasta 80 caracteres. */
const noteExcerpt = (content: string) => {
  const line = content.replace(/\s+/g, ' ').trim()
  return line.length > 80 ? `${line.slice(0, 79)}…` : line
}

/**
 * Notas visibles desde un objetivo:
 * - deal: las suyas
 * - contact: las suyas + las de todos sus deals
 * - company: solo las suyas
 */
export async function listNotes(target: NoteTarget) {
  const where = {
    deal: () => eq(notes.dealId, target.id),
    contact: () => or(
      eq(notes.contactId, target.id),
      inArray(notes.dealId, dealIdsOfContact(target.id)),
    ),
    company: () => eq(notes.companyId, target.id),
  }[target.type]()

  const [, list] = await Promise.all([
    assertNoteTargetExists(target),
    selectNotes().where(where).orderBy(desc(notes.createdAt)),
  ])
  const attachments = await attachmentsByNote(list.map((n) => n.id))
  return list.map((n) => toNote(n, attachments.get(n.id) ?? []))
}

/** Una nota con sus adjuntos, tal como la ve la API. */
async function getNote(id: string) {
  const [[note], attachments] = await Promise.all([
    selectNotes().where(eq(notes.id, id)),
    attachmentsByNote([id]),
  ])
  if (!note) notFound('la nota', id)
  return toNote(note, attachments.get(id) ?? [])
}

/** Crea la nota. Las de un deal también quedan en su historial, firmadas por el autor. */
export async function createNote(
  target: NoteTarget,
  content: string,
  authorId: string,
  attachmentIds: string[] = [],
  source: ActivitySource = 'ui',
) {
  await assertNoteTargetExists(target)

  // En una transacción: si un adjunto no es válido, la nota tampoco se guarda.
  const created = await withTx(async (db) => {
    const [row] = await db
      .insert(notes)
      .values({
        content,
        authorId,
        dealId: target.type === 'deal' ? target.id : null,
        contactId: target.type === 'contact' ? target.id : null,
        companyId: target.type === 'company' ? target.id : null,
      })
      .returning({ id: notes.id })
    await linkAttachments(db, row!.id, authorId, attachmentIds)
    if (target.type === 'deal') {
      await logActivity(db, target.id, source, 'note_added', `Nota agregada: «${noteExcerpt(content)}»`, authorId)
    }
    return row!
  })

  return getNote(created.id)
}

/** Edita el texto de una nota; queda anotado quién la editó y, si es de un deal, en su historial. */
export async function updateNote(id: string, content: string, editorId: string, source: ActivitySource = 'ui') {
  const [current] = await useDb()
    .select({ content: notes.content, dealId: notes.dealId })
    .from(notes)
    .where(eq(notes.id, id))
  if (!current) notFound('la nota', id)
  // Sin cambios no se toca la nota ni el historial
  if (current.content === content) return getNote(id)

  await withTx(async (db) => {
    await db.update(notes).set({ content, updatedBy: editorId }).where(eq(notes.id, id))
    if (current.dealId) {
      await logActivity(db, current.dealId, source, 'note_edited', `Nota editada: «${noteExcerpt(content)}»`, editorId)
    }
  })

  return getNote(id)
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

/** El responsable de un deal debe ser una persona, no un usuario de sistema. */
async function assertOwnerIsPerson(db: Db, id: string | null | undefined) {
  if (!id) return
  const [row] = await db.select({ isSystem: users.isSystem }).from(users).where(eq(users.id, id))
  if (!row) notFound('el usuario', id)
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

// Empresas

const companyNameTaken = (name: string | undefined) => conflict(`Ya existe una empresa llamada "${name}"`)

export async function createCompany(input: CompanyInput) {
  try {
    const [company] = await useDb()
      .insert(companies)
      .values({ ...input, website: normalizeWebsite(input.website) })
      .returning()
    return company!
  } catch (e) {
    if (isUniqueViolation(e)) companyNameTaken(input.name)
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
    if (!company) notFound('la empresa', id)
    return company
  } catch (e) {
    if (isUniqueViolation(e)) companyNameTaken(input.name)
    throw e
  }
}

/** Sus contactos quedan sin empresa (FK set null); sus notas se borran. */
export async function deleteCompany(id: string) {
  const [deleted] = await useDb().delete(companies).where(eq(companies.id, id)).returning({ id: companies.id })
  if (!deleted) notFound('la empresa', id)
}

// Contactos

export async function createContact(input: ContactInput) {
  const db = useDb()
  if (input.companyId) await assertExists(db, companies, input.companyId)
  const [contact] = await db.insert(contacts).values(input).returning()
  return contact!
}

export async function updateContact(id: string, input: ContactUpdateInput) {
  assertHasChanges(input)
  const db = useDb()
  if (input.companyId) await assertExists(db, companies, input.companyId)
  const [contact] = await db.update(contacts).set(input).where(eq(contacts.id, id)).returning()
  if (!contact) notFound('el contacto', id)
  return contact
}

/**
 * Deja de participar en sus deals (cascade) y sus notas se borran. En los deals
 * donde era el principal, asciende al siguiente contacto.
 */
export async function deleteContact(id: string) {
  return withTx(async (db) => {
    const wasPrimaryIn = await db
      .select({ dealId: dealContacts.dealId })
      .from(dealContacts)
      .where(and(eq(dealContacts.contactId, id), eq(dealContacts.isPrimary, true)))
    const [deleted] = await db.delete(contacts).where(eq(contacts.id, id)).returning({ id: contacts.id })
    if (!deleted) notFound('el contacto', id)
    await promoteOldestContact(db, wasPrimaryIn.map((row) => row.dealId))
  })
}

// Contactos de un deal

/** En cada deal dado, marca como principal a su contacto más antiguo (si queda alguno), en un solo UPDATE. */
async function promoteOldestContact(db: Db, dealIds: string[]) {
  if (dealIds.length === 0) return
  const oldest = db
    .selectDistinctOn([dealContacts.dealId], { dealId: dealContacts.dealId, contactId: dealContacts.contactId })
    .from(dealContacts)
    .where(inArray(dealContacts.dealId, dealIds))
    .orderBy(dealContacts.dealId, asc(dealContacts.createdAt))
    .as('oldest')
  await db
    .update(dealContacts)
    .set({ isPrimary: true })
    .from(oldest)
    .where(and(eq(dealContacts.dealId, oldest.dealId), eq(dealContacts.contactId, oldest.contactId)))
}

/** Suma un contacto al deal; si es el primero, queda como principal. Si ya participa, no hace nada. */
export async function addDealContact(dealId: string, contactId: string) {
  return withTx(async (db) => {
    const [, , count] = await Promise.all([
      assertExists(db, deals, dealId),
      assertExists(db, contacts, contactId),
      countRows(db, dealContacts, eq(dealContacts.dealId, dealId)),
    ])
    await db
      .insert(dealContacts)
      .values({ dealId, contactId, isPrimary: count === 0 })
      .onConflictDoNothing()
  })
}

/** Quita un contacto del deal; si era el principal, asciende al más antiguo de los que quedan. */
export async function removeDealContact(dealId: string, contactId: string) {
  return withTx(async (db) => {
    const [removed] = await db
      .delete(dealContacts)
      .where(and(eq(dealContacts.dealId, dealId), eq(dealContacts.contactId, contactId)))
      .returning({ isPrimary: dealContacts.isPrimary })
    if (!removed) throw createError({ statusCode: 404, statusMessage: 'El contacto no participa en este deal' })
    if (removed.isPrimary) await promoteOldestContact(db, [dealId])
  })
}

/** Deja a este contacto como el principal del deal (y desmarca al anterior). */
export async function setPrimaryDealContact(dealId: string, contactId: string) {
  return withTx(async (db) => {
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
  return withTx(async (db) => {
    const [current] = await Promise.all([getDealWithStageName(db, id), assertOwnerIsPerson(db, input.ownerId)])

    let position: number | undefined
    let stageChange: string | undefined
    if (input.stageId && input.stageId !== current.deal.stageId) {
      const target = await assertStageExists(db, input.stageId)
      position = await nextPositionInStage(db, target.id)
      stageChange = stageChangeText(current.stageName, target.name)
    }

    const [updated] = await db
      .update(deals)
      // Drizzle omite las claves undefined (position solo si cambia de etapa)
      .set({ ...input, position })
      .where(eq(deals.id, id))
      .returning()

    if (stageChange) await logActivity(db, id, source, 'stage_change', stageChange)
    return updated!
  })
}

/** Borra el deal junto con sus actividades y notas (cascade). */
export async function deleteDeal(id: string) {
  const [deleted] = await useDb().delete(deals).where(eq(deals.id, id)).returning({ id: deals.id })
  if (!deleted) notFound('el deal', id)
}

/** Historial del deal, más reciente primero. */
export async function listActivities(dealId: string) {
  const db = useDb()
  const [, list] = await Promise.all([
    assertExists(db, deals, dealId),
    db.select({
      id: activities.id,
      type: activities.type,
      content: activities.content,
      createdAt: activities.createdAt,
      author: { id: users.id, name: users.name },
    })
      .from(activities)
      .leftJoin(users, eq(activities.authorId, users.id))
      .where(eq(activities.dealId, dealId))
      .orderBy(desc(activities.createdAt)),
  ])
  // leftJoin: sin autor, Drizzle devuelve { id: null, name: null }
  return list.map((a) => ({ ...a, author: a.author?.id ? a.author : null }))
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
  return rows.map((v) => ({ ...v, builtIn: false as const }))
}

export async function createView(userId: string, input: ViewCreateInput) {
  const [view] = await useDb().insert(savedViews).values({ userId, ...input }).returning(viewColumns)
  return { ...view!, builtIn: false as const }
}

/** Solo el dueño la edita; las reglas se validan contra el listado de la vista. */
export async function updateView(userId: string, id: string, input: ViewUpdateInput) {
  const db = useDb()
  const [current] = await db.select(viewColumns).from(savedViews).where(and(eq(savedViews.id, id), eq(savedViews.userId, userId)))
  if (!current) notFound('la vista', id)
  if (input.filters) {
    const issues = viewRuleIssues(current.resource, input.filters)
    if (issues.length) throw createError({ statusCode: 400, statusMessage: issues[0]!.message, data: { issues } })
  }
  const [view] = await db.update(savedViews).set(input).where(eq(savedViews.id, id)).returning(viewColumns)
  return { ...view!, builtIn: false as const }
}

export async function deleteView(userId: string, id: string) {
  const [deleted] = await useDb()
    .delete(savedViews)
    .where(and(eq(savedViews.id, id), eq(savedViews.userId, userId)))
    .returning({ id: savedViews.id })
  if (!deleted) notFound('la vista', id)
}
