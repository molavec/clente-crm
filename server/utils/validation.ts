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
  contactName: z.string().trim().min(1).optional().describe('Nombre de un contacto nuevo, si no se pasa contactId'),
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

const optionalEmail = z.string().trim().max(320).nullable().optional()
  .transform((v) => (v === undefined ? undefined : v || null))
  .refine((v) => v == null || z.email().safeParse(v).success, 'Email inválido')

export const contactSchema = z.object({
  name: z.string().trim().min(1, 'El nombre es obligatorio').max(200),
  email: optionalEmail,
  phone: optionalText(50),
  companyId: z.uuid().nullable().optional(),
})
export const contactUpdateSchema = contactSchema.partial()

export const companySchema = z.object({
  name: z.string().trim().min(1, 'El nombre es obligatorio').max(200),
  website: optionalText(500),
  industry: optionalText(100),
  email: optionalEmail,
  phone: optionalText(50),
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
