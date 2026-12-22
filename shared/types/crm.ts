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
  /** Texto libre (en deals antiguos, una clave de DEAL_SOURCES: usa `optionLabel` para mostrarla). */
  source: string | null
  tags: string[]
  createdAt: string
  updatedAt: string
  /** Etapa del deal (para filtrar y mostrar sin buscarla en el tablero). */
  stage: StageRef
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

/** Etapa con su color, calculado en el cliente al cargarla (ver withStageColors). */
export interface ColoredStage extends Stage {
  color: string
}

export interface BoardStage extends ColoredStage {
  deals: BoardDeal[]
}

/** Referencia mínima a otra entidad (empresa, pipeline, usuario...). */
export interface EntityRef {
  id: string
  name: string
}

export interface ContactRow extends Pick<Contact, 'id' | 'name' | 'emails' | 'phones' | 'email' | 'phone' | 'role' | 'createdAt'> {
  company: EntityRef | null
  dealCount: number
}

export interface CompanyRow extends Pick<Company, 'id' | 'name' | 'website' | 'industry' | 'size' | 'email' | 'phone' | 'createdAt'> {
  contactCount: number
  dealCount: number
}

export type StageRef = Pick<Stage, 'id' | 'name' | 'outcome'>

export interface NoteAttachment {
  id: string
  /** Nombre original del archivo. */
  name: string
  mimeType: string
  size: number
  createdAt: string
}

export interface Note {
  id: string
  content: string
  createdAt: string
  updatedAt: string
  author: { id: string, name: string, isSystem: boolean }
  /** Quién la editó por última vez; null si nunca se editó (la fecha de edición es `updatedAt`). */
  updatedBy: { id: string, name: string } | null
  /** Deal al que pertenece la nota (null si es de un contacto o empresa). */
  deal: { id: string, title: string } | null
  attachments: NoteAttachment[]
}

export type UserRef = EntityRef

/** Contacto que participa en un deal. */
export interface DealContact extends Contact {
  isPrimary: boolean
  company: EntityRef | null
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
  pipeline: EntityRef
  owner: UserRef | null
  /** Todos los contactos del deal: el principal primero. */
  contacts: DealContact[]
}

/** Deal en listas livianas (drawer para vincular deals): con su etapa y contacto principal. */
export interface DealOption {
  id: string
  title: string
  value: number
  stage: StageRef
  contact: EntityRef | null
}

/** Deal en las fichas de contacto y empresa. */
export interface DealSummary {
  id: string
  title: string
  value: number
  stage: StageRef
}

export interface ContactDetail extends Contact {
  company: Company | null
  deals: DealSummary[]
}

export interface CompanyDetail extends Company {
  contacts: { id: string, name: string, email: string | null, phone: string | null, dealCount: number }[]
  /** Deals en que participa algún contacto de la empresa, con su contacto principal. */
  deals: (DealSummary & { contact: EntityRef | null })[]
}

export type ActivityType = 'note' | 'note_added' | 'note_edited' | 'stage_change' | 'mcp_action'

export interface Activity {
  id: string
  type: ActivityType
  content: string
  createdAt: string
  /** Quién hizo la acción; null en las entradas antiguas o automáticas. */
  author: { id: string, name: string } | null
}

export interface Breadcrumb {
  label: string
  to?: string
}
