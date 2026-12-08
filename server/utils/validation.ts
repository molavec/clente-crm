import type { H3Event } from 'h3'
import { z } from 'zod'

// Mensajes de validación por defecto en español
z.config(z.locales.es())

/**
 * Esquemas de entrada compartidos entre la API REST (z.object(shape))
 * y las herramientas MCP (inputSchema: shape).
 */
export const createDealShape = {
  title: z.string().trim().min(1).describe('Título del negocio o proyecto'),
  value: z.number().int().min(0).optional().describe('Valor estimado en moneda local (entero)'),
  stageId: z.uuid().describe('UUID de la etapa inicial'),
  contactId: z.uuid().optional().describe('UUID de un contacto existente (tiene prioridad sobre contactName)'),
  contactName: z.string().trim().min(1).optional().describe('Nombre completo de un contacto nuevo, si no se pasa contactId (la primera palabra es el nombre y el resto los apellidos)'),
  contactEmail: z.email().optional().describe('Correo electrónico del contacto nuevo'),
  company: z.string().trim().min(1).optional().describe('Empresa del contacto nuevo (se reutiliza si ya existe, si no se crea)'),
}

export const moveDealShape = {
  dealId: z.uuid().describe('UUID del deal a mover'),
  stageId: z.uuid().describe('UUID de la etapa destino'),
  position: z.number().finite().optional().describe('Posición fraccionaria; si se omite, va al final de la etapa'),
  note: z.string().trim().min(1).optional().describe('Nota de seguimiento que queda en el historial'),
}

export const createDealSchema = z.object(createDealShape)
export const moveDealSchema = z.object(moveDealShape)

export type CreateDealInput = z.infer<typeof createDealSchema>
export type MoveDealInput = z.infer<typeof moveDealSchema>

export const idParamSchema = z.object({ id: z.uuid() })

export const noteTargetType = z.enum(['deal', 'contact', 'company'])

export const createNoteShape = {
  content: z.string().trim().min(1).max(10000).describe('Texto de la nota'),
}

export const noteTargetShape = {
  targetType: noteTargetType.describe('Tipo de objetivo: deal, contact o company'),
  targetId: z.uuid().describe('UUID del deal, contacto o empresa'),
}

export const createNoteSchema = z.object(createNoteShape)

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
  emails: plainList(emailValue, dedupeKey.email),
  phones: plainList(phoneValue, dedupeKey.phone),
  address: optionalText(500),
})
export const companyUpdateSchema = companySchema.partial()

export const dealUpdateSchema = z.object({
  title: z.string().trim().min(1, 'El título es obligatorio').max(300),
  value: z.number().int().min(0),
  stageId: z.uuid(),
  contactId: z.uuid().nullable(),
}).partial()

export type ContactInput = z.infer<typeof contactSchema>
export type ContactUpdateInput = z.infer<typeof contactUpdateSchema>
export type CompanyInput = z.infer<typeof companySchema>
export type CompanyUpdateInput = z.infer<typeof companyUpdateSchema>
export type DealUpdateInput = z.infer<typeof dealUpdateSchema>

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

export function routeParamsAs<T extends z.ZodType>(event: H3Event, schema: T) {
  return parseWith(schema, getRouterParams(event))
}
