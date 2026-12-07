// Tipos serializados (JSON) que la API entrega al frontend.

export interface Company {
  id: string
  name: string
  website: string | null
  industry: string | null
  createdAt: string
}

export interface Contact {
  id: string
  name: string
  email: string | null
  phone: string | null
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
