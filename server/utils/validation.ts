import type { H3Event } from 'h3'
import { z } from 'zod'
import { FILTER_FIELDS, FILTER_OPS, OPS_BY_TYPE, VIEW_RESOURCES, type FilterRule, type ViewResource } from '../../shared/utils/filters'

// Mensajes de validación por defecto en español
z.config(z.locales.es())

/**
 * Esquemas de entrada compartidos entre la API REST (z.object(shape))
 * y las herramientas MCP (inputSchema: shape).
 */
export const moveDealShape = {
  dealId: z.uuid().describe('UUID del deal a mover'),
  stageId: z.uuid().describe('UUID de la etapa destino'),
  position: z.number().finite().optional().describe('Posición fraccionaria; si se omite, va al final de la etapa'),
  note: z.string().trim().min(1).optional().describe('Nota de seguimiento que queda en el historial'),
}

export const moveDealSchema = z.object(moveDealShape)

export type MoveDealInput = z.infer<typeof moveDealSchema>

export const idParamSchema = z.object({ id: z.uuid() })
export const dealContactParamsSchema = z.object({ id: z.uuid(), contactId: z.uuid() })
export const addDealContactSchema = z.object({ contactId: z.uuid() })
export const setPrimarySchema = z.object({ isPrimary: z.literal(true, 'Solo se puede marcar como principal') })

export const noteTargetType = z.enum(['deal', 'contact', 'company'])

export const createNoteShape = {
  content: z.string().trim().min(1).max(10000).describe('Texto de la nota'),
}

/** Cuerpo de POST /api/<recurso>/[id]/notes en la UI: texto + adjuntos ya subidos (solo REST, no MCP). */
export const createNoteWithAttachmentsSchema = z.object({
  ...createNoteShape,
  attachmentIds: z.array(z.uuid()).max(10).default([]),
})

/** Cuerpo de PATCH /api/notes/[id]. */
export const updateNoteSchema = z.object(createNoteShape)

export const attachmentPresignSchema = z.object({
  name: z.string().max(255).default(''),
  type: z.string().max(255).default(''),
  size: z.coerce.number().int().positive(),
  noteId: z.uuid().optional(),
})

export const attachmentCompleteSchema = z.object({ id: z.uuid() })

export const noteTargetShape = {
  targetType: noteTargetType.describe('Tipo de objetivo: deal, contact o company'),
  targetId: z.uuid().describe('UUID del deal, contacto o empresa'),
}

export const createNoteSchema = z.object(createNoteShape)

/** Herramienta MCP companies-search. */
export const companiesSearchShape = {
  query: z.string().trim().min(1).describe('Texto a buscar en el nombre o la industria de la empresa'),
  limit: z.number().int().min(1).max(100).optional().describe('Máximo de resultados (por defecto 20)'),
}

export type NoteTargetType = z.infer<typeof noteTargetType>
export interface NoteTarget { type: NoteTargetType, id: string }

// ─── CRUD de contactos, empresas y deals ───────────────────────────────────

/**
 * Texto opcional de formulario: '' o solo espacios se guardan como null.
 * undefined se conserva (en PATCH significa "no cambiar").
 */
const optionalText = (max: number) =>
  z.string().trim().max(max).nullable().optional()
    .transform((v) => (v === undefined ? undefined : v || null))

const labelEnum = (labels: Record<string, string>) => z.enum(Object.keys(labels) as [string, ...string[]])

const emailValue = z.string().trim().max(320)
  .refine((v) => v === '' || z.email().safeParse(v).success, 'Email inválido')
const phoneValue = z.string().trim().max(50)
  .refine((v) => v === '' || /\d/.test(v), 'Teléfono inválido')

/** Clave para detectar repetidos: correo sin mayúsculas, teléfono por sus dígitos. */
const dedupeKey = { email: (v: string) => v.toLowerCase(), phone: phoneDigits }

/**
 * Lista de correos o teléfonos. Descarta los vacíos y los repetidos conservando
 * el orden: el primero es el principal.
 */
function valueList<T>(item: z.ZodType<T>, getValue: (item: T) => string, key: (v: string) => string) {
  return z.array(item)
    .max(20, 'Máximo 20 elementos')
    .transform((list) => {
      const seen = new Set<string>()
      return list.filter((entry) => {
        const value = getValue(entry)
        if (!value || seen.has(key(value))) return false
        seen.add(key(value))
        return true
      })
    })
    .optional()
}

/** Contactos: { value, label } con tipo (Trabajo, Móvil…). */
const labeledList = (value: z.ZodType<string>, labels: Record<string, string>, key: (v: string) => string) =>
  valueList(z.object({ value, label: labelEnum(labels) }), (e) => e.value, key)

/** Empresas: solo los valores, sin tipo. */
const plainList = (value: z.ZodType<string>, key: (v: string) => string) =>
  valueList(value, (v) => v, key)

// Nombre y apellidos van separados; `name` (nombre completo) lo genera la base de datos.
// Se capitalizan si vienen en minúscula ("juan de la fuente" → "Juan" / "de la Fuente").
export const contactSchema = z.object({
  firstName: z.string().trim().min(1, 'El nombre es obligatorio').max(100)
    .transform((v) => capitalizeName(v)),
  lastName: optionalText(150).transform((v) => (v ? capitalizeName(v, { atStart: false }) : v)),
  emails: labeledList(emailValue, EMAIL_LABELS, dedupeKey.email),
  phones: labeledList(phoneValue, PHONE_LABELS, dedupeKey.phone),
  role: optionalText(100),
  companyId: z.uuid().nullable().optional(),
})
export const contactUpdateSchema = contactSchema.partial()

export const companySchema = z.object({
  name: z.string().trim().min(1, 'El nombre es obligatorio').max(200),
  website: optionalText(500),
  industry: optionalText(100),
  size: labelEnum(COMPANY_SIZES).nullable().optional(),
  emails: plainList(emailValue, dedupeKey.email),
  phones: plainList(phoneValue, dedupeKey.phone),
  address: optionalText(500),
})
export const companyUpdateSchema = companySchema.partial()

/** Etiquetas: sin vacías ni repetidas (sin distinguir mayúsculas), en orden. */
const tagList = valueList(z.string().trim().max(40, 'Etiqueta de máximo 40 caracteres'), (t) => t, (t) => t.toLowerCase())

/** Porcentaje entero 0–100 (probabilidad de un deal o de una etapa). */
const percent = z.number().int('Debe ser un número entero').min(0, 'Entre 0 y 100').max(100, 'Entre 0 y 100')

/**
 * Datos de seguimiento de un deal: compartidos por la edición (PATCH) y la
 * creación (API y herramienta MCP create-lead).
 */
const dealDetailsShape = {
  probability: percent.nullable()
    .describe('Probabilidad de cierre en % (0–100); null para heredar la de la etapa'),
  expectedCloseDate: z.iso.date('Fecha inválida (AAAA-MM-DD)').nullable()
    .describe('Fecha estimada de cierre, AAAA-MM-DD'),
  source: z.string().trim().max(60, 'Máximo 60 caracteres').nullable().transform((v) => v || null)
    .describe(`Origen del lead, en texto libre (p. ej. ${Object.values(DEAL_SOURCES).join(', ')}). GET /api/deals/sources lista los que ya se usan.`),
  tags: tagList.describe('Etiquetas libres del deal (p. ej. ["Q1", "Infraestructura"])'),
}

const dealTitle = z.string().trim().min(1, 'El título es obligatorio').max(300, 'Máximo 300 caracteres')
const dealValue = z.number().int().min(0)

export const dealUpdateSchema = z.object({
  title: dealTitle,
  value: dealValue,
  stageId: z.uuid(),
  ownerId: z.uuid().nullable(),
  ...dealDetailsShape,
}).partial()

/** Alta de deal: lo usan la API REST (z.object) y la herramienta MCP create-lead (inputSchema). */
export const createDealShape = {
  title: dealTitle.describe('Título del negocio o proyecto'),
  value: dealValue.optional().describe('Valor estimado en moneda local (entero)'),
  stageId: z.uuid().describe('UUID de la etapa inicial'),
  contactId: z.uuid().optional().describe('UUID de un contacto existente (tiene prioridad sobre contactName)'),
  contactName: z.string().trim().min(1).optional().describe('Nombre completo de un contacto nuevo, si no se pasa contactId (la primera palabra es el nombre y el resto los apellidos)'),
  contactEmail: z.email().optional().describe('Correo electrónico del contacto nuevo'),
  company: z.string().trim().min(1).optional().describe('Empresa del contacto nuevo (se reutiliza si ya existe, si no se crea)'),
  ...z.object(dealDetailsShape).partial().shape,
}

export const createDealSchema = z.object(createDealShape)

/** Pipelines y sus etapas. */
const pipelineName = z.string().trim().min(1, 'El nombre es obligatorio').max(100, 'Máximo 100 caracteres')
export const createPipelineSchema = z.object({ name: pipelineName.optional() })
export const pipelineUpdateSchema = z.object({ name: pipelineName })
export const pipelineQuerySchema = z.object({ pipelineId: z.uuid().optional() })

export const stageSchema = z.object({
  name: z.string().trim().min(1, 'El nombre es obligatorio').max(60, 'Máximo 60 caracteres'),
  probability: percent.optional(),
})
export const stageUpdateSchema = stageSchema.partial()
export const stageOrderSchema = z.object({
  stageIds: z.array(z.uuid()).min(1, 'Indica el orden de las etapas'),
})

/** Vistas guardadas: nombre y reglas de filtro, cada regla con un campo existente del recurso. */
const filterRuleSchema = z.object({
  field: z.string().trim().min(1).max(50),
  op: z.enum(FILTER_OPS),
  value: z.union([z.string().trim().max(200), z.number().finite(), z.null()]).optional(),
})
const viewName = z.string().trim().min(1, 'El nombre es obligatorio').max(60, 'Máximo 60 caracteres')
const viewFilters = z.array(filterRuleSchema).max(20, 'Máximo 20 filtros')

/** Errores de las reglas: cada una debe usar un campo del recurso y un operador válido para su tipo. */
export const viewRuleIssues = (resource: ViewResource, rules: FilterRule[]) =>
  rules.flatMap((rule, i) => {
    const field = FILTER_FIELDS[resource][rule.field]
    if (!field) return [{ path: ['filters', i, 'field'], message: `Campo desconocido: ${rule.field}` }]
    if (!OPS_BY_TYPE[field.type].includes(rule.op)) return [{ path: ['filters', i, 'op'], message: `Operador no válido para ${field.label}` }]
    return []
  })

export const viewCreateSchema = z.object({
  resource: z.enum(VIEW_RESOURCES),
  name: viewName,
  filters: viewFilters.default([]),
}).superRefine((v, ctx) => {
  for (const issue of viewRuleIssues(v.resource, v.filters)) ctx.addIssue({ code: 'custom', ...issue })
})

/** El recurso de una vista no cambia; sus reglas se revisan contra el de la vista guardada (en el servicio). */
export const viewUpdateSchema = z.object({
  name: viewName.optional(),
  filters: viewFilters.optional(),
})

// ─── Login ──────────────────────────────────────────────────────────────────

const loginEmail = z.string().trim().toLowerCase().pipe(z.email('Email inválido'))

const newPassword = z.string().min(10, 'La contraseña debe tener al menos 10 caracteres').max(200)

export const loginSchema = z.object({
  email: loginEmail,
  password: z.string().min(1, 'Escribe tu contraseña').max(200),
})

export const signupSchema = z.object({
  name: z.string().trim().min(1, 'Escribe tu nombre').max(120),
  email: loginEmail,
  password: newPassword,
})

export const changePasswordSchema = z.object({
  currentPassword: z.string().max(200).default(''),
  password: newPassword,
})

export const resetPasswordSchema = z.object({
  token: z.string().min(1).max(200),
  password: newPassword,
})

export type LoginInput = z.infer<typeof loginSchema>
export type SignupInput = z.infer<typeof signupSchema>
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>

// ─── OAuth para clientes MCP ────────────────────────────────────────────────
// Nombres de campo de OAuth (snake_case): así los envían los clientes.

const authMethod = z.enum(['none', 'client_secret_post', 'client_secret_basic'])

/** Registro dinámico (RFC 7591); los campos que no se usan se ignoran. */
export const oauthRegisterSchema = z.object({
  client_name: z.string().trim().max(200).optional(),
  redirect_uris: z.array(z.string().refine((uri) => isValidRedirectUri(uri), 'URI de vuelta no permitida')).min(1).max(10),
  token_endpoint_auth_method: authMethod.optional(),
})

export const oauthAuthorizeQuerySchema = z.object({
  response_type: z.literal('code', 'Solo se admite response_type=code'),
  client_id: z.string().min(1).max(200),
  redirect_uri: z.string().min(1).max(2048),
  code_challenge: z.string().min(43).max(128),
  code_challenge_method: z.literal('S256', 'Solo se admite PKCE con S256'),
  state: z.string().max(2000).optional(),
  scope: z.string().max(200).optional(),
  resource: z.string().max(2048).optional(),
})

export const oauthDecisionSchema = oauthAuthorizeQuerySchema.extend({
  decision: z.enum(['approve', 'deny']),
})

/** Cuerpo del endpoint de tokens (los campos que pide cada grant se revisan en el servicio). */
export const oauthTokenSchema = z.object({
  grant_type: z.string().min(1),
  code: z.string().optional(),
  redirect_uri: z.string().optional(),
  code_verifier: z.string().optional(),
  refresh_token: z.string().optional(),
  client_id: z.string().optional(),
  client_secret: z.string().optional(),
  resource: z.string().optional(),
})

export const apiKeyCreateSchema = z.object({
  name: z.string().trim().min(1, 'Ponle un nombre a la clave').max(120),
  // Sin indicarlo, la clave sirve solo para MCP (como antes de existir el alcance "api")
  scopes: z.array(z.enum(KEY_SCOPES)).min(1, 'Elige al menos un alcance').default([MCP_SCOPE]),
})

export type OAuthRegisterInput = z.infer<typeof oauthRegisterSchema>
export type OAuthAuthorizeQuery = z.infer<typeof oauthAuthorizeQuerySchema>
export type OAuthDecisionInput = z.infer<typeof oauthDecisionSchema>
export type OAuthTokenInput = z.infer<typeof oauthTokenSchema>

export type CreateDealInput = z.infer<typeof createDealSchema>

export type ContactInput = z.infer<typeof contactSchema>
export type ContactUpdateInput = z.infer<typeof contactUpdateSchema>
export type CompanyInput = z.infer<typeof companySchema>
export type CompanyUpdateInput = z.infer<typeof companyUpdateSchema>
export type DealUpdateInput = z.infer<typeof dealUpdateSchema>
export type StageInput = z.infer<typeof stageSchema>
export type StageUpdateInput = z.infer<typeof stageUpdateSchema>
export type ViewCreateInput = z.infer<typeof viewCreateSchema>
export type ViewUpdateInput = z.infer<typeof viewUpdateSchema>

/**
 * Valida con Zod y responde 400 con el primer error como statusMessage legible
 * ("email: Email inválido") y la lista completa en data.issues.
 * No se usa readValidatedBody de h3 porque re-envuelve cualquier error del
 * validador como "Validation Error" y el mensaje se pierde.
 */
export function parseWith<T extends z.ZodType>(schema: T, input: unknown): z.infer<T> {
  const result = schema.safeParse(input)
  if (result.success) return result.data
  const issues = result.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message }))
  const first = issues[0]!
  throw createError({
    statusCode: 400,
    statusMessage: first.path ? `${first.path}: ${first.message}` : first.message,
    data: { issues },
  })
}

export async function readBodyAs<T extends z.ZodType>(event: H3Event, schema: T) {
  return parseWith(schema, await readBody(event))
}

export function queryAs<T extends z.ZodType>(event: H3Event, schema: T) {
  return parseWith(schema, getQuery(event))
}

export function routeParamsAs<T extends z.ZodType>(event: H3Event, schema: T) {
  return parseWith(schema, getRouterParams(event))
}
