// Tipos serializados (JSON) que la API entrega al frontend.

export interface Company {
  id: string
  name: string
  website: string | null
  industry: string | null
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
  contactId: string | null
  position: number
  createdAt: string
  updatedAt: string
  contact: Contact | null
  company: Company | null
}

export interface BoardStage {
  id: string
  name: string
  color: string
  order: number
  deals: BoardDeal[]
}

export interface ContactRow {
  id: string
  name: string
  emails: ContactValue[]
  phones: ContactValue[]
  email: string | null
  phone: string | null
  createdAt: string
  company: { id: string, name: string } | null
  dealCount: number
}

export interface CompanyRow {
  id: string
  name: string
  website: string | null
  industry: string | null
  createdAt: string
  contactCount: number
  dealCount: number
}

export interface StageRef {
  id: string
  name: string
  color: string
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

export interface DealDetail extends BoardDeal {
  stage: StageRef
}

export interface ContactDetail extends Contact {
  company: Company | null
  deals: { id: string, title: string, value: number, stage: StageRef }[]
}

export interface CompanyDetail extends Company {
  contacts: { id: string, name: string, email: string | null, phone: string | null, dealCount: number }[]
  deals: { id: string, title: string, value: number, stage: StageRef, contact: { id: string, name: string } }[]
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
