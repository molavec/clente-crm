// Especificación OpenAPI 3.1 de la API REST para n8n, Make y scripts.
// Se arma aquí, desde un registro de endpoints, y se sirve en /api/openapi.json (visor en /api/docs).
// Los cuerpos salen de los mismos esquemas Zod que validan las peticiones (validation.ts), así no se desfasan.
// No se usa `defineRouteMeta` de Nitro: lee su argumento al compilar y no admite esquemas importados.
// Una ruta nueva de deals, contactos, empresas o notas se agrega a ENDPOINTS.
import { z } from 'zod'

type Method = 'get' | 'post' | 'patch' | 'delete'
type Body = keyof typeof SCHEMAS

interface Endpoint {
  method: Method
  path: string
  tag: string
  summary: string
  description?: string
  body?: Body
  /** Código de éxito (200 por defecto). */
  status?: 200 | 201 | 204
  /** Forma de la respuesta: un objeto, una lista o nada. */
  returns?: 'object' | 'array' | 'none'
  /** Esquema de RESPONSES del objeto (o de cada elemento de la lista) que se devuelve. */
  response?: keyof typeof RESPONSES
}

/** Esquemas de cuerpo que se publican en components.schemas. */
const SCHEMAS = {
  CreateDeal: createDealSchema,
  UpdateDeal: dealUpdateSchema,
  MoveDeal: moveDealSchema,
  AddDealContact: addDealContactSchema,
  SetPrimaryDealContact: setPrimarySchema,
  CreateContact: contactSchema,
  UpdateContact: contactUpdateSchema,
  CreateCompany: companySchema,
  UpdateCompany: companyUpdateSchema,
  CreateNote: createNoteWithAttachmentsSchema,
  UpdateNote: updateNoteSchema,
}

// Esquemas de respuesta, a mano: reflejan shared/types/crm.ts (lo que serializa la API).
const str = { type: 'string' }
const int = { type: 'integer' }
const uuid = { type: 'string', format: 'uuid' }
const date = { type: 'string', format: 'date-time', description: 'ISO 8601' }
const nullable = (schema: Record<string, unknown>) => ({ ...schema, type: [schema.type, 'null'] })
const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` })
const refOrNull = (name: string) => ({ oneOf: [ref(name), { type: 'null' }] })
const list = (items: unknown) => ({ type: 'array', items })
const object = (properties: Record<string, unknown>) => ({ type: 'object', properties })

const stageRef = object({ id: uuid, name: str, outcome: { enum: ['won', 'lost', null], description: 'Etapa de cierre: ganado, perdido o null si está abierta.' } })
const entityRef = object({ id: uuid, name: str })
const contactValues = { type: 'array', items: object({ value: str, label: { enum: ['work', 'personal', 'other', 'mobile', 'home'], description: 'Emails: work, personal, other. Teléfonos: mobile, work, home, other.' } }) }

const contactFields = {
  id: uuid,
  firstName: str,
  lastName: nullable(str),
  name: { ...str, description: 'Nombre completo (lo calcula el servidor).' },
  emails: contactValues,
  phones: contactValues,
  email: { ...nullable(str), description: 'Correo principal: el primero de `emails`.' },
  phone: { ...nullable(str), description: 'Teléfono principal: el primero de `phones`.' },
  role: nullable(str),
  companyId: nullable(uuid),
  createdAt: date,
}
const companyFields = {
  id: uuid,
  name: str,
  website: nullable(str),
  industry: nullable(str),
  size: nullable(str),
  emails: list(str),
  phones: list(str),
  email: nullable(str),
  phone: nullable(str),
  address: nullable(str),
  createdAt: date,
}
const dealFields = {
  id: uuid,
  title: str,
  value: { ...int, description: 'Valor en moneda local (entero).' },
  stageId: uuid,
  position: { type: 'number' },
  probability: { ...int, description: 'Probabilidad de cierre en % (0–100): la editada a mano o la de su etapa.' },
  expectedCloseDate: { ...nullable(str), description: 'AAAA-MM-DD' },
  ownerId: nullable(uuid),
  source: nullable(str),
  tags: list(str),
  createdAt: date,
  updatedAt: date,
}

/** Esquemas de respuesta que se publican en components.schemas. */
const RESPONSES = {
  Me: object({ id: uuid, name: str, hasPassword: { type: 'boolean' } }),
  Deal: object(dealFields),
  DealOption: object({ id: uuid, title: str, value: int, stage: stageRef, contact: nullable(entityRef) }),
  DealDetail: object({
    ...dealFields,
    probabilityInherited: { type: 'boolean', description: 'true si la probabilidad viene de la etapa.' },
    stage: stageRef,
    pipeline: entityRef,
    owner: nullable(entityRef),
    contact: { ...refOrNull('Contact'), description: 'Contacto principal.' },
    company: { ...refOrNull('Company'), description: 'Empresa del contacto principal.' },
    contacts: { ...list({ allOf: [ref('Contact'), object({ isPrimary: { type: 'boolean' }, company: nullable(entityRef) })] }), description: 'Todos los contactos; el principal primero.' },
  }),
  Contact: object(contactFields),
  ContactRow: object({
    id: uuid, name: str, emails: contactValues, phones: contactValues, email: nullable(str), phone: nullable(str), role: nullable(str), createdAt: date,
    company: nullable(entityRef), dealCount: int,
  }),
  ContactDetail: object({
    ...contactFields,
    company: refOrNull('Company'),
    deals: list(object({ id: uuid, title: str, value: int, stage: stageRef })),
  }),
  Company: object(companyFields),
  CompanyRow: object({
    id: uuid, name: str, website: nullable(str), industry: nullable(str), size: nullable(str), email: nullable(str), phone: nullable(str), createdAt: date,
    contactCount: int, dealCount: int,
  }),
  CompanyDetail: object({
    ...companyFields,
    contacts: list(object({ id: uuid, name: str, email: nullable(str), phone: nullable(str), dealCount: int })),
    deals: list(object({ id: uuid, title: str, value: int, stage: stageRef, contact: nullable(entityRef) })),
  }),
  Note: object({
    id: uuid,
    content: str,
    createdAt: date,
    updatedAt: date,
    author: object({ id: uuid, name: str, isSystem: { type: 'boolean' } }),
    updatedBy: { ...nullable(entityRef), description: 'Quién la editó por última vez; null si nunca se editó.' },
    deal: nullable(object({ id: uuid, title: str })),
    attachments: list(object({ id: uuid, name: str, mimeType: str, size: int, createdAt: date })),
  }),
  Activity: object({
    id: uuid,
    type: { enum: ['note', 'note_added', 'note_edited', 'stage_change', 'mcp_action'] },
    content: str,
    createdAt: date,
    author: nullable(entityRef),
  }),
}

const NOTE_TARGETS = [
  { slug: 'deals', tag: 'Deals', label: 'del deal' },
  { slug: 'contacts', tag: 'Contactos', label: 'del contacto' },
  { slug: 'companies', tag: 'Empresas', label: 'de la empresa' },
]

interface Shapes { list: keyof typeof RESPONSES, one: keyof typeof RESPONSES, detail: keyof typeof RESPONSES }

const crud = (slug: string, tag: string, singular: string, plural: string, create: Body, update: Body, shapes: Shapes): Endpoint[] => [
  { method: 'get', path: `/api/${slug}`, tag, summary: `Listar ${plural}`, returns: 'array', response: shapes.list },
  { method: 'post', path: `/api/${slug}`, tag, summary: `Crear ${singular}`, body: create, status: 201, returns: 'object', response: shapes.one },
  { method: 'get', path: `/api/${slug}/{id}`, tag, summary: `Ver ${singular}`, returns: 'object', response: shapes.detail },
  { method: 'patch', path: `/api/${slug}/{id}`, tag, summary: `Editar ${singular}`, description: 'Solo se cambian los campos que se envían.', body: update, returns: 'object', response: shapes.one },
  { method: 'delete', path: `/api/${slug}/{id}`, tag, summary: `Eliminar ${singular}`, status: 204, returns: 'none' },
]

const ENDPOINTS: Endpoint[] = [
  { method: 'get', path: '/api/me', tag: 'Cuenta', summary: 'Persona dueña de la clave', description: 'Sirve para comprobar que la clave funciona.', returns: 'object', response: 'Me' },

  ...crud('deals', 'Deals', 'un deal', 'los deals', 'CreateDeal', 'UpdateDeal', { list: 'DealOption', one: 'Deal', detail: 'DealDetail' }),
  { method: 'patch', path: '/api/deals/move', tag: 'Deals', summary: 'Mover un deal de etapa', body: 'MoveDeal', returns: 'object', response: 'Deal' },
  { method: 'get', path: '/api/deals/{id}/activities', tag: 'Deals', summary: 'Historial de actividad de un deal', returns: 'array', response: 'Activity' },
  { method: 'post', path: '/api/deals/{id}/contacts', tag: 'Deals', summary: 'Sumar un contacto al deal', description: 'El primero queda como principal.', body: 'AddDealContact', status: 201, returns: 'object', response: 'DealDetail' },
  { method: 'patch', path: '/api/deals/{id}/contacts/{contactId}', tag: 'Deals', summary: 'Marcar el contacto principal del deal', body: 'SetPrimaryDealContact', returns: 'object', response: 'DealDetail' },
  { method: 'delete', path: '/api/deals/{id}/contacts/{contactId}', tag: 'Deals', summary: 'Quitar un contacto del deal', description: 'Si era el principal, asciende al siguiente.', returns: 'object', response: 'DealDetail' },

  ...crud('contacts', 'Contactos', 'un contacto', 'los contactos', 'CreateContact', 'UpdateContact', { list: 'ContactRow', one: 'Contact', detail: 'ContactDetail' }),
  ...crud('companies', 'Empresas', 'una empresa', 'las empresas', 'CreateCompany', 'UpdateCompany', { list: 'CompanyRow', one: 'Company', detail: 'CompanyDetail' }),

  ...NOTE_TARGETS.flatMap(({ slug, tag, label }): Endpoint[] => [
    { method: 'get', path: `/api/${slug}/{id}/notes`, tag: 'Notas', summary: `Notas ${label}`, returns: 'array', response: 'Note' },
    { method: 'post', path: `/api/${slug}/{id}/notes`, tag: 'Notas', summary: `Agregar una nota ${label}`, description: `La nota queda a nombre de la persona dueña de la clave. Recurso: ${tag}.`, body: 'CreateNote', status: 201, returns: 'object', response: 'Note' },
  ]),
  { method: 'patch', path: '/api/notes/{id}', tag: 'Notas', summary: 'Editar una nota', body: 'UpdateNote', returns: 'object', response: 'Note' },
]

const TAGS = [
  { name: 'Cuenta', description: 'Comprobar la clave.' },
  { name: 'Deals', description: 'Negocios del pipeline: crear, mover de etapa, contactos y actividad.' },
  { name: 'Contactos', description: 'Personas.' },
  { name: 'Empresas', description: 'Organizaciones.' },
  { name: 'Notas', description: 'Notas de deals, contactos y empresas.' },
]

/** Esquema JSON de lo que acepta la API (entrada), sin las transformaciones de Zod. */
const toJsonSchema = (schema: z.ZodType) => {
  const { $schema: _omit, ...json } = z.toJSONSchema(schema, { io: 'input', unrepresentable: 'any' }) as Record<string, unknown>
  return json
}

const errorResponse = (description: string) => ({
  description,
  content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
})

const pathParameters = (path: string) =>
  [...path.matchAll(/{(\w+)}/g)].map(([, name]) => ({
    name,
    in: 'path',
    required: true,
    schema: { type: 'string', format: 'uuid' },
  }))

const responseSchema = (endpoint: Endpoint, returns: 'object' | 'array' | 'none') => {
  const item = endpoint.response ? ref(endpoint.response) : { type: 'object' }
  return returns === 'array' ? list(item) : item
}

const operation = (endpoint: Endpoint) => {
  const status = endpoint.status ?? 200
  const returns = endpoint.returns ?? 'object'
  const success = status === 204
    ? { description: 'Hecho; sin contenido.' }
    : {
        description: status === 201 ? 'Creado.' : 'Correcto.',
        content: { 'application/json': { schema: responseSchema(endpoint, returns) } },
      }

  return {
    tags: [endpoint.tag],
    summary: endpoint.summary,
    ...(endpoint.description && { description: endpoint.description }),
    parameters: pathParameters(endpoint.path),
    ...(endpoint.body && {
      requestBody: {
        required: true,
        content: { 'application/json': { schema: { $ref: `#/components/schemas/${endpoint.body}` } } },
      },
    }),
    responses: {
      [status]: success,
      ...(endpoint.body && { 400: errorResponse('Datos inválidos: el mensaje indica el campo.') }),
      401: errorResponse('Falta la clave, es inválida, se revocó o no tiene alcance API.'),
      ...(endpoint.path.includes('{') && { 404: errorResponse('No existe el recurso.') }),
    },
  }
}

/** Documento OpenAPI; `origin` es la URL pública de esta instalación. */
export const buildOpenApiSpec = (origin: string) => {
  const paths: Record<string, Record<string, unknown>> = {}
  for (const endpoint of ENDPOINTS) {
    paths[endpoint.path] ??= {}
    paths[endpoint.path]![endpoint.method] = operation(endpoint)
  }

  return {
    openapi: '3.1.0',
    info: {
      title: 'Clente CRM API',
      version: '1.0.0',
      description: [
        'API REST para conectar n8n, Make o scripts.',
        '',
        '**Autenticación:** crea una clave en Configuración → Agentes IA y API, con el alcance **API REST**, y envíala en cada petición: `Authorization: Bearer nxc_key_…`. Las acciones quedan a nombre de la persona dueña de la clave.',
        '',
        '**Fuera de la API por clave:** crear o revocar claves, cambiar la contraseña, los ajustes de la organización y el consentimiento OAuth solo funcionan con la sesión del navegador.',
        '',
        '**Errores:** `{ "statusCode": 400, "statusMessage": "campo: mensaje", "data": { "issues": [...] } }`.',
      ].join('\n'),
    },
    servers: [{ url: origin }],
    tags: TAGS,
    security: [{ bearerAuth: [] }],
    paths,
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', description: 'Clave personal con alcance API REST (`nxc_key_…`).' },
      },
      schemas: {
        ...Object.fromEntries(Object.entries(SCHEMAS).map(([name, schema]) => [name, toJsonSchema(schema)])),
        ...RESPONSES,
        Error: {
          type: 'object',
          properties: {
            statusCode: { type: 'integer' },
            statusMessage: { type: 'string' },
            data: { type: 'object', properties: { issues: { type: 'array', items: { type: 'object', properties: { path: { type: 'string' }, message: { type: 'string' } } } } } },
          },
        },
      },
    },
  }
}

/** Página del visor (Scalar) que lee la especificación; Scalar se carga desde un CDN. */
export const apiDocsHtml = () => `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Clente CRM · API</title>
  </head>
  <body>
    <script id="api-reference" data-url="/api/openapi.json"></script>
    <script src="https://cdn.jsdelivr.net/npm/@scalar/api-reference"></script>
  </body>
</html>`
