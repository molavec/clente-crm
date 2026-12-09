// Datos ficticios para las muestras de la landing (imitan la app, no la usan).

export type MockOutcome = 'won' | 'lost' | null

export interface MockStage {
  id: string
  name: string
  probability: number
  outcome: MockOutcome
}

export interface MockDeal {
  id: number
  title: string
  company: string
  contact: string
  owner: string
  value: number
  close: string
  stageId: string
  probability: number
  hot?: boolean
}

export interface MockContact {
  id: number
  name: string
  role: string
  company: string
  email: string
  phone: string
  deals: { title: string, stageId: string }[]
  notes: { when: string, text: string }[]
}

export const MOCK_STAGES: MockStage[] = [
  { id: 'new', name: 'Nuevo Lead', probability: 10, outcome: null },
  { id: 'contacted', name: 'Contactado', probability: 30, outcome: null },
  { id: 'proposal', name: 'Propuesta Enviada', probability: 60, outcome: null },
  { id: 'won', name: 'Ganado', probability: 100, outcome: 'won' },
  { id: 'lost', name: 'Perdido', probability: 0, outcome: 'lost' },
]

export const MOCK_DEALS: MockDeal[] = [
  { id: 1, title: 'Plataforma de reservas', company: 'Andes Logística', contact: 'Valentina Rojas', owner: 'VR', value: 5000, close: '12 ene', stageId: 'new', probability: 10 },
  { id: 2, title: 'Renovación anual', company: 'Café Altamira', contact: 'Tomás Pérez', owner: 'TP', value: 2400, close: '20 ene', stageId: 'new', probability: 10 },
  { id: 3, title: 'Migración a la nube', company: 'Pampa Agro', contact: 'Lucía Méndez', owner: 'LM', value: 18000, close: '3 feb', stageId: 'contacted', probability: 30, hot: true },
  { id: 4, title: 'App de fidelización', company: 'Mercado Sur', contact: 'Diego Castro', owner: 'DC', value: 9600, close: '28 ene', stageId: 'contacted', probability: 30 },
  { id: 5, title: 'Licencias equipo ventas', company: 'Andes Logística', contact: 'Valentina Rojas', owner: 'VR', value: 7200, close: '15 ene', stageId: 'proposal', probability: 60 },
  { id: 6, title: 'Rediseño e-commerce', company: 'Mercado Sur', contact: 'Camila Soto', owner: 'CS', value: 14500, close: '9 ene', stageId: 'proposal', probability: 60, hot: true },
  { id: 7, title: 'Consultoría de datos', company: 'Pampa Agro', contact: 'Lucía Méndez', owner: 'LM', value: 22000, close: '2 dic', stageId: 'won', probability: 100 },
  { id: 8, title: 'Kiosco digital', company: 'Café Altamira', contact: 'Tomás Pérez', owner: 'TP', value: 3100, close: '25 nov', stageId: 'lost', probability: 0 },
]

export const MOCK_CONTACTS: MockContact[] = [
  {
    id: 1, name: 'Valentina Rojas', role: 'Gerente de Operaciones', company: 'Andes Logística',
    email: 'valentina@andeslog.cl', phone: '+56 9 5555 0101',
    deals: [{ title: 'Plataforma de reservas', stageId: 'new' }, { title: 'Licencias equipo ventas', stageId: 'proposal' }],
    notes: [{ when: 'Hoy', text: 'Pidió demo para el jueves a las 10:00.' }, { when: 'Hace 3 días', text: 'Le interesa integrar con su ERP.' }],
  },
  {
    id: 2, name: 'Lucía Méndez', role: 'CTO', company: 'Pampa Agro',
    email: 'lucia@pampaagro.ar', phone: '+54 11 5555 0202',
    deals: [{ title: 'Migración a la nube', stageId: 'contacted' }, { title: 'Consultoría de datos', stageId: 'won' }],
    notes: [{ when: 'Ayer', text: 'Firmó la consultoría. ¡Cliente feliz!' }, { when: 'Hace 1 semana', text: 'Evalúan migrar 40 servidores.' }],
  },
  {
    id: 3, name: 'Diego Castro', role: 'Director Comercial', company: 'Mercado Sur',
    email: 'diego@mercadosur.pe', phone: '+51 9 5555 0303',
    deals: [{ title: 'App de fidelización', stageId: 'contacted' }],
    notes: [{ when: 'Hace 2 días', text: 'Enviar casos de éxito de retail.' }],
  },
  {
    id: 4, name: 'Tomás Pérez', role: 'Dueño', company: 'Café Altamira',
    email: 'tomas@altamira.mx', phone: '+52 55 5555 0404',
    deals: [{ title: 'Renovación anual', stageId: 'new' }, { title: 'Kiosco digital', stageId: 'lost' }],
    notes: [{ when: 'Hace 5 días', text: 'El kiosco queda para el próximo año.' }],
  },
]

/** Color de etapa como en la app: las abiertas de verde claro a verde; Ganado verde y Perdido rojo. */
export const stageColor = (stageId: string) => {
  const stage = MOCK_STAGES.find((s) => s.id === stageId)
  if (!stage) return 'var(--crm-base-300)'
  if (stage.outcome === 'won') return 'var(--crm-success)'
  if (stage.outcome === 'lost') return 'var(--crm-error)'
  const open = MOCK_STAGES.filter((s) => !s.outcome)
  const i = open.indexOf(stage)
  const pct = Math.round(40 + (60 * i) / open.length)
  return `color-mix(in oklab, var(--crm-success) ${pct}%, white)`
}

export const formatMoney = (value: number) => `$${Math.round(value).toLocaleString('es-CL')}`

export const initials = (name: string) =>
  name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()
