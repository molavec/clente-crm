import { z } from 'zod'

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
