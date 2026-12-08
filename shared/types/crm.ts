// Tipos serializados (JSON) que la API entrega al frontend.

export interface Company {
  id: string
  name: string
  website: string | null
  industry: string | null
  /** Clave de COMPANY_SIZES. */
  size: string | null
  emails: string[]
  phones: string[]
  /** Correo principal (columna generada: el primero de emails). */
  email: string | null
  /** Teléfono principal (columna generada: el primero de phones). */
  phone: string | null
  address: string | null
  createdAt: string
}

/** Un correo o teléfono de un contacto, con su etiqueta (ver CONTACT_LABELS). */
export interface ContactValue {
  value: string
  label: string
}

export interface Contact {
  id: string
  firstName: string
  lastName: string | null
  /** Nombre completo (columna generada: firstName + lastName). */
  name: string
  emails: ContactValue[]
  phones: ContactValue[]
  /** Correo principal (columna generada: el primero de emails). */
  email: string | null
  /** Teléfono principal (columna generada: el primero de phones). */
  phone: string | null
  role: string | null
  companyId: string | null
  createdAt: string
}

export interface BoardDeal {
  id: string
  title: string
  value: number
  stageId: string
  position: number
  /** Probabilidad de cierre en % (0–100): la editada a mano o la de su etapa. */
  probability: number
  /** true si la probabilidad viene de la etapa (cambia al moverlo). */
  probabilityInherited: boolean
  /** Cierre estimado, 'AAAA-MM-DD'. */
  expectedCloseDate: string | null
  ownerId: string | null
  /** Clave de DEAL_SOURCES. */
  source: string | null
  tags: string[]
  createdAt: string
  updatedAt: string
  /** Contacto principal del deal. */
  contact: Contact | null
  /** Empresa del contacto principal (un deal no tiene empresa propia). */
  company: Company | null
}

/** Etapa de cierre: 'won' (ganado) o 'lost' (perdido); null si está abierta. */
export type StageOutcome = 'won' | 'lost' | null

export interface Stage {
  id: string
  pipelineId: string
  name: string
  order: number
  outcome: StageOutcome
  /** Probabilidad de cierre en % de los deals en esta etapa. */
  probability: number
}

export interface BoardStage extends Stage {
  deals: BoardDeal[]
}

export interface ContactRow {
  id: string
  name: string
  emails: ContactValue[]
  phones: ContactValue[]
  email: string | null
  phone: string | null
  role: string | null
  createdAt: string
  company: { id: string, name: string } | null
  dealCount: number
}

export interface CompanyRow {
  id: string
  name: string
  website: string | null
  industry: string | null
  /** Clave de COMPANY_SIZES. */
  size: string | null
  email: string | null
  phone: string | null
  createdAt: string
  contactCount: number
  dealCount: number
}

export interface StageRef {
  id: string
  name: string
  outcome: StageOutcome
}

export interface Note {
  id: string
  content: string
  createdAt: string
  updatedAt: string
  author: { id: string, name: string, isSystem: boolean }
  /** Deal al que pertenece la nota (null si es de un contacto o empresa). */
  deal: { id: string, title: string } | null
}

export interface UserRef {
  id: string
  name: string
}

/** Contacto que participa en un deal. */
export interface DealContact extends Contact {
  isPrimary: boolean
  company: { id: string, name: string } | null
}

/** Pipeline en el menú y los selectores. */
export interface PipelineRow {
  id: string
  name: string
  order: number
  dealCount: number
  /** Deals en etapas abiertas (sin outcome) y la suma de su valor. */
  openCount: number
  openValue: number
  wonCount: number
}

export interface PipelineStage extends Stage {
  dealCount: number
}

/** Pipeline con sus etapas (vista de configuración). */
export interface PipelineDetail {
  id: string
  name: string
  order: number
  createdAt: string
  stages: PipelineStage[]
}

export interface DealDetail extends BoardDeal {
  stage: StageRef
  pipeline: { id: string, name: string }
  owner: UserRef | null
  /** Todos los contactos del deal: el principal primero. */
  contacts: DealContact[]
}

export interface ContactDetail extends Contact {
  company: Company | null
  deals: { id: string, title: string, value: number, stage: StageRef }[]
}

export interface CompanyDetail extends Company {
  contacts: { id: string, name: string, email: string | null, phone: string | null, dealCount: number }[]
  /** Deals en que participa algún contacto de la empresa, con su contacto principal. */
  deals: { id: string, title: string, value: number, stage: StageRef, contact: { id: string, name: string } | null }[]
}

export interface Activity {
  id: string
  type: 'note' | 'stage_change' | 'mcp_action' | string
  content: string
  createdAt: string
}

export interface Breadcrumb {
  label: string
  to?: string
}
