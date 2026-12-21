import { asc, eq, sql } from 'drizzle-orm'
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js'
import { ensureDefaults, type DefaultUserOptions } from './bootstrap'
import { companies, contacts, dealContacts, deals, notes, stages, users } from './schema'

// Datos de prueba de la demo pública (DEMO_MODE): borra todo salvo los usuarios y vuelve
// a cargar datos ficticios. Lo usan `pnpm db:seed-demo` y GET /api/demo/reset.
// Módulo sin auto-imports de Nuxt: el script corre fuera de Nitro.

// Tablas que se vacían (users se conserva: notas y deals apuntan a él)
const RESET_TABLES = [
  'note_attachments', 'notes', 'activities', 'deal_contacts', 'deals', 'contacts', 'companies', 'stages', 'pipelines',
  'saved_views', 'app_settings', 'api_tokens', 'oauth_codes', 'oauth_clients',
]

const COMPANIES = [
  { name: 'Andes Logística', industry: 'Logística', size: '51-200', website: 'https://andes-logistica.example' },
  { name: 'Pacífico Foods', industry: 'Alimentos', size: '201-500', website: 'https://pacifico-foods.example' },
  { name: 'Nube Austral', industry: 'Software', size: '11-50', website: 'https://nubeaustral.example' },
  { name: 'Clínica Mirador', industry: 'Salud', size: '51-200', website: 'https://clinicamirador.example' },
  { name: 'Constructora Roble', industry: 'Construcción', size: '501-1000', website: 'https://roble.example' },
  { name: 'EduPlus', industry: 'Educación', size: '11-50', website: 'https://eduplus.example' },
  { name: 'Viña Los Cerros', industry: 'Vinos', size: '1-10', website: 'https://loscerros.example' },
  { name: 'Retail Sur', industry: 'Retail', size: '1000+', website: 'https://retailsur.example' },
]

// [nombre, apellido, cargo, índice de empresa]
const CONTACTS: [string, string, string, number][] = [
  ['Camila', 'Rojas', 'Gerente de Operaciones', 0],
  ['Diego', 'Fuentes', 'CFO', 0],
  ['Valentina', 'Soto', 'Jefa de Compras', 1],
  ['Matías', 'Herrera', 'Gerente General', 1],
  ['Sofía', 'Muñoz', 'CTO', 2],
  ['Benjamín', 'Díaz', 'Product Manager', 2],
  ['Isidora', 'Castro', 'Directora Médica', 3],
  ['Tomás', 'Vargas', 'Administrador', 3],
  ['Antonia', 'Reyes', 'Gerente de Proyectos', 4],
  ['Joaquín', 'Morales', 'Jefe de Bodega', 4],
  ['Florencia', 'Pérez', 'Directora Académica', 5],
  ['Lucas', 'Silva', 'Fundador', 6],
  ['Martina', 'Torres', 'Gerente de Marketing', 7],
  ['Agustín', 'Navarro', 'Jefe de TI', 7],
  ['Emilia', 'Campos', 'Analista de Compras', 7],
]

// [título, valor, índice de etapa (orden del pipeline), índice de contacto, origen, días hasta el cierre]
const DEALS: [string, number, number, number, string, number][] = [
  ['Ruteo de flota 2027', 12_000_000, 0, 0, 'website', 60],
  ['Licencias de software contable', 3_500_000, 1, 1, 'referral', 30],
  ['Abastecimiento anual', 25_000_000, 2, 2, 'event', 20],
  ['Expansión a regiones', 40_000_000, 0, 3, 'outbound', 90],
  ['Migración a la nube', 8_000_000, 1, 4, 'linkedin', 45],
  ['Integración API de pagos', 2_400_000, 3, 5, 'referral', -10],
  ['Agenda médica online', 6_000_000, 2, 6, 'website', 15],
  ['Mantención de equipos', 1_800_000, 4, 7, 'outbound', -20],
  ['Obra Torre Norte', 95_000_000, 1, 8, 'event', 120],
  ['Control de inventario', 4_200_000, 0, 9, 'linkedin', 50],
  ['Plataforma de cursos', 7_500_000, 2, 10, 'referral', 25],
  ['Tienda online', 1_200_000, 3, 11, 'website', -5],
  ['Campaña de temporada', 15_000_000, 1, 12, 'linkedin', 35],
  ['Renovación de POS', 22_000_000, 2, 13, 'outbound', 40],
  ['Capacitación de personal', 900_000, 4, 14, 'other', -30],
  ['Piloto de analítica', 3_000_000, 0, 13, 'event', 70],
]

const NOTES = [
  'Pidió una demo con el equipo de operaciones la próxima semana.',
  'Enviada la propuesta; esperan aprobación del directorio.',
  'Interesados, pero el presupuesto se libera en el próximo trimestre.',
  'Llamada de seguimiento: comparan con otros dos proveedores.',
]

const addDays = (days: number) => {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toISOString().slice(0, 10)
}

const slug = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

export const resetDemoData = async (db: PostgresJsDatabase<any>, defaultUser: DefaultUserOptions, log = console.log) => {
  await db.execute(sql.raw(`TRUNCATE ${RESET_TABLES.map((t) => `"${t}"`).join(', ')} RESTART IDENTITY CASCADE`))
  log('Demo: datos borrados.')

  await ensureDefaults(db, defaultUser, log)

  const [owner] = await db.select({ id: users.id }).from(users).where(eq(sql`lower(${users.email})`, defaultUser.email.toLowerCase()))
  const stageRows = await db.select({ id: stages.id, probability: stages.probability }).from(stages).orderBy(asc(stages.order))

  const companyRows = await db
    .insert(companies)
    .values(COMPANIES.map((c) => ({ ...c, emails: [`contacto@${new URL(c.website).hostname}`] })))
    .returning({ id: companies.id, website: companies.website })

  const contactRows = await db
    .insert(contacts)
    .values(CONTACTS.map(([firstName, lastName, role, ci], i) => ({
      firstName,
      lastName,
      role,
      companyId: companyRows[ci]!.id,
      emails: [{ value: `${slug(firstName)}.${slug(lastName)}@${new URL(companyRows[ci]!.website!).hostname}`, label: 'Trabajo' }],
      phones: [{ value: `+56 9 5555 ${String(1000 + i * 37)}`, label: 'Móvil' }],
    })))
    .returning({ id: contacts.id })

  const dealRows = await db
    .insert(deals)
    .values(DEALS.map(([title, value, si, , source, days], i) => ({
      title,
      value,
      stageId: stageRows[si]!.id,
      position: (i + 1) * 1000,
      probability: stageRows[si]!.probability,
      expectedCloseDate: addDays(days),
      ownerId: owner?.id,
      source,
    })))
    .returning({ id: deals.id })

  await db.insert(dealContacts).values(DEALS.map(([, , , ci], i) => ({ dealId: dealRows[i]!.id, contactId: contactRows[ci]!.id, isPrimary: true })))

  if (owner) {
    await db.insert(notes).values(dealRows.slice(0, 8).map((d, i) => ({ dealId: d.id, authorId: owner.id, content: NOTES[i % NOTES.length]! })))
  }

  log(`Demo: ${companyRows.length} empresas, ${contactRows.length} contactos y ${dealRows.length} deals cargados.`)
}
