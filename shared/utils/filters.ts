// Filtros de los listados (deals, contactos y empresas) y su evaluación.
// Una regla es { field, op, value }: "Valor ≥ 10.000.000", "Empresa está vacío".
// Viven en shared: el navegador filtra con ellas y el servidor valida las vistas guardadas.

import type { BoardDeal, CompanyRow, ContactRow, StageOutcome } from '../types/crm'
import { COMPANY_SIZES, DEAL_SOURCES, daysUntil, toOptions } from './deal-options'
import { normalizeText } from './names'

// ─── Modelo ─────────────────────────────────────────────────────────────────

export const FILTER_OPS = [
  'contains', 'not_contains', 'is', 'is_not', 'empty', 'not_empty', 'gte', 'lte',
  'before', 'after', 'last_days', 'next_days', 'older_than_days', 'this_month', 'overdue', 'me',
] as const

export type FilterOp = (typeof FILTER_OPS)[number]

export interface FilterRule {
  field: string
  op: FilterOp
  value?: string | number | null
}

export type FilterFieldType = 'text' | 'number' | 'date' | 'select' | 'user'

export interface FilterOption {
  value: string
  label: string
}

export interface FilterField<Row> {
  label: string
  type: FilterFieldType
  get: (row: Row) => unknown
  /** Opciones fijas de un campo 'select'. */
  options?: FilterOption[]
  /** Opciones que se conocen en tiempo de ejecución (etapas del pipeline, usuarios). */
  dynamicOptions?: 'stages' | 'users'
}

/** Datos del momento en que se filtra: quién soy (para "Mis deals") y hoy. */
export interface FilterContext {
  userId?: string | null
  today?: Date
}

export const VIEW_RESOURCES = ['deals', 'contacts', 'companies'] as const
export type ViewResource = (typeof VIEW_RESOURCES)[number]

// ─── Operadores ─────────────────────────────────────────────────────────────

/** Operadores de cada tipo de campo, en el orden del selector. */
export const OPS_BY_TYPE: Record<FilterFieldType, FilterOp[]> = {
  text: ['contains', 'not_contains', 'empty', 'not_empty'],
  number: ['gte', 'lte', 'empty', 'not_empty'],
  date: ['last_days', 'next_days', 'older_than_days', 'this_month', 'overdue', 'before', 'after', 'empty', 'not_empty'],
  select: ['is', 'is_not', 'empty', 'not_empty'],
  user: ['me', 'is', 'empty', 'not_empty'],
}

export const OP_LABELS: Record<FilterOp, string> = {
  contains: 'contiene',
  not_contains: 'no contiene',
  is: 'es',
  is_not: 'no es',
  empty: 'está vacío',
  not_empty: 'tiene valor',
  gte: '≥',
  lte: '≤',
  before: 'antes del',
  after: 'después del',
  last_days: 'en los últimos',
  next_days: 'en los próximos',
  older_than_days: 'hace más de',
  this_month: 'este mes',
  overdue: 'ya pasó',
  me: 'soy yo',
}

/** Qué pide cada operador: nada, texto, número, fecha, una opción o una cantidad de días. */
export const opValueKind = (op: FilterOp, type: FilterFieldType): 'none' | 'text' | 'number' | 'date' | 'option' | 'days' => {
  if (['empty', 'not_empty', 'this_month', 'overdue', 'me'].includes(op)) return 'none'
  if (['last_days', 'next_days', 'older_than_days'].includes(op)) return 'days'
  if (op === 'before' || op === 'after') return 'date'
  if (op === 'is' || op === 'is_not') return 'option'
  return type === 'number' ? 'number' : 'text'
}

// ─── Campos por recurso ─────────────────────────────────────────────────────

/** Deal con su etapa, tal como se filtra en el tablero y la lista. */
export type DealFilterRow = BoardDeal & { stageName: string, stageOutcome: StageOutcome }

const STATUS_OPTIONS: FilterOption[] = [
  { value: 'open', label: 'Abierto' },
  { value: 'won', label: 'Ganado' },
  { value: 'lost', label: 'Perdido' },
]

export const DEAL_FILTER_FIELDS: Record<string, FilterField<DealFilterRow>> = {
  title: { label: 'Oportunidad', type: 'text', get: (d) => d.title },
  contact: { label: 'Contacto', type: 'text', get: (d) => d.contact?.name },
  company: { label: 'Empresa', type: 'text', get: (d) => d.company?.name },
  status: { label: 'Estado', type: 'select', options: STATUS_OPTIONS, get: (d) => d.stageOutcome ?? 'open' },
  // Por nombre y no por id: una vista sirve en todos los pipelines que tengan esa etapa
  stage: { label: 'Etapa', type: 'select', dynamicOptions: 'stages', get: (d) => d.stageName },
  value: { label: 'Valor', type: 'number', get: (d) => d.value },
  probability: { label: 'Probabilidad', type: 'number', get: (d) => d.probability },
  close: { label: 'Cierre estimado', type: 'date', get: (d) => d.expectedCloseDate },
  owner: { label: 'Responsable', type: 'user', dynamicOptions: 'users', get: (d) => d.ownerId },
  source: { label: 'Origen', type: 'select', options: toOptions(DEAL_SOURCES), get: (d) => d.source },
  tags: { label: 'Etiquetas', type: 'text', get: (d) => d.tags },
  created: { label: 'Creado', type: 'date', get: (d) => d.createdAt },
  updated: { label: 'Última modificación', type: 'date', get: (d) => d.updatedAt },
}

export const CONTACT_FILTER_FIELDS: Record<string, FilterField<ContactRow>> = {
  name: { label: 'Nombre', type: 'text', get: (c) => c.name },
  email: { label: 'Email', type: 'text', get: (c) => c.emails.map((e) => e.value) },
  phone: { label: 'Teléfono', type: 'text', get: (c) => c.phones.map((p) => p.value) },
  company: { label: 'Empresa', type: 'text', get: (c) => c.company?.name },
  role: { label: 'Cargo', type: 'text', get: (c) => c.role },
  deals: { label: 'Deals', type: 'number', get: (c) => c.dealCount },
  created: { label: 'Creado', type: 'date', get: (c) => c.createdAt },
}

export const COMPANY_FILTER_FIELDS: Record<string, FilterField<CompanyRow>> = {
  name: { label: 'Nombre', type: 'text', get: (c) => c.name },
  industry: { label: 'Industria', type: 'text', get: (c) => c.industry },
  size: { label: 'Tamaño', type: 'select', options: toOptions(COMPANY_SIZES), get: (c) => c.size },
  website: { label: 'Sitio web', type: 'text', get: (c) => c.website },
  contacts: { label: 'Contactos', type: 'number', get: (c) => c.contactCount },
  deals: { label: 'Deals', type: 'number', get: (c) => c.dealCount },
  created: { label: 'Creada', type: 'date', get: (c) => c.createdAt },
}

/** Campos de cada recurso (para validar reglas sin conocer el tipo de fila). */
export const FILTER_FIELDS: Record<ViewResource, Record<string, FilterField<never>>> = {
  deals: DEAL_FILTER_FIELDS,
  contacts: CONTACT_FILTER_FIELDS,
  companies: COMPANY_FILTER_FIELDS,
}

// ─── Evaluación ─────────────────────────────────────────────────────────────

const isEmpty = (raw: unknown) =>
  raw === null || raw === undefined || raw === '' || (Array.isArray(raw) && raw.length === 0)

/** 'AAAA-MM-DD' local de una fecha ISO (o la misma si ya es solo fecha). */
const toLocalDay = (iso: string) => {
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso
  const d = new Date(iso)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const matchesDate = (raw: string, rule: FilterRule, today: Date) => {
  const days = daysUntil(toLocalDay(raw), today) // negativo: ya pasó
  const n = Number(rule.value)
  switch (rule.op) {
    case 'last_days': return days <= 0 && days >= -n
    case 'next_days': return days >= 0 && days <= n
    case 'older_than_days': return days < -n
    case 'overdue': return days < 0
    case 'this_month': {
      const day = toLocalDay(raw)
      return day.slice(0, 7) === toLocalDay(today.toISOString()).slice(0, 7)
    }
    case 'before': return typeof rule.value === 'string' && toLocalDay(raw) < rule.value
    case 'after': return typeof rule.value === 'string' && toLocalDay(raw) > rule.value
    default: return true
  }
}

/** ¿El valor de un campo cumple la regla? */
export const matchesRule = (raw: unknown, type: FilterFieldType, rule: FilterRule, ctx: FilterContext = {}) => {
  if (rule.op === 'empty') return isEmpty(raw)
  if (rule.op === 'not_empty') return !isEmpty(raw)

  switch (type) {
    case 'text': {
      const text = normalizeText(Array.isArray(raw) ? raw.join(' ') : String(raw ?? ''))
      const query = normalizeText(String(rule.value ?? ''))
      return rule.op === 'not_contains' ? !text.includes(query) : text.includes(query)
    }
    case 'number': {
      if (typeof raw !== 'number') return false
      const n = Number(rule.value)
      return rule.op === 'gte' ? raw >= n : raw <= n
    }
    case 'date':
      return typeof raw === 'string' && matchesDate(raw, rule, ctx.today ?? new Date())
    case 'select':
      return rule.op === 'is_not' ? raw !== rule.value : raw === rule.value
    case 'user':
      if (rule.op === 'me') return !!ctx.userId && raw === ctx.userId
      return raw === rule.value
  }
}

/** Filas que cumplen todas las reglas (las reglas con campo desconocido se ignoran). */
export const filterRows = <Row>(rows: Row[], rules: FilterRule[], fields: Record<string, FilterField<Row>>, ctx: FilterContext = {}) => {
  const active = rules.filter((r) => fields[r.field])
  if (active.length === 0) return rows
  return rows.filter((row) => active.every((r) => {
    const field = fields[r.field]!
    return matchesRule(field.get(row), field.type, r, ctx)
  }))
}

/** ¿La regla está completa? (tiene valor si su operador lo pide). */
export const isRuleComplete = (rule: FilterRule, type: FilterFieldType) => {
  const kind = opValueKind(rule.op, type)
  if (kind === 'none') return true
  if (kind === 'number' || kind === 'days') return rule.value !== '' && rule.value !== null && rule.value !== undefined && Number.isFinite(Number(rule.value))
  return rule.value !== '' && rule.value !== null && rule.value !== undefined
}
