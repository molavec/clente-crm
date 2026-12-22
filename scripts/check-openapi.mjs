// Revisa que la referencia de la API (server/utils/openapi.ts) cubra todas las rutas de los recursos que documenta.
// Uso, con el servidor en marcha:  pnpm check:openapi [http://localhost:3000]
// Los recursos "documentados" son los que ya aparecen en la spec (deals, contacts, companies, notes, me); una ruta
// nueva de uno de ellos que falte en ENDPOINTS hace fallar el script. Recursos sin documentar se ignoran.
import { readdirSync } from 'node:fs'
import { join } from 'node:path'

const base = (process.argv[2] ?? 'http://localhost:3000').replace(/\/$/, '')
const API_DIR = 'server/api'

const files = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
  entry.isDirectory() ? files(join(dir, entry.name)) : [join(dir, entry.name)])

// server/api/deals/[id]/notes.post.ts → "POST /api/deals/{id}/notes"
const routeOf = (file) => {
  const match = file.slice('server'.length).match(/^(.*)\.(get|post|put|patch|delete)\.ts$/)
  if (!match) return null
  const path = match[1].replace(/\/index$/, '').replace(/\[(\w+)\]/g, '{$1}')
  return `${match[2].toUpperCase()} ${path}`
}

const spec = await fetch(`${base}/api/openapi.json`).then((res) => {
  if (!res.ok) throw new Error(`${base}/api/openapi.json respondió ${res.status}`)
  return res.json()
})

const documented = new Set(Object.entries(spec.paths).flatMap(([path, ops]) => Object.keys(ops).map((m) => `${m.toUpperCase()} ${path}`)))
const resources = new Set(Object.keys(spec.paths).map((path) => path.split('/')[2]))
const resourceOf = (route) => route.split(' ')[1].split('/')[2]
// /api/me/* (claves, contraseña, preferencias) no se documenta: solo /api/me
const isInScope = (route) => resources.has(resourceOf(route)) && !(resourceOf(route) === 'me' && route.split('/').length > 3)

const real = new Set(files(API_DIR).map(routeOf).filter(Boolean).filter(isInScope))
const missing = [...real].filter((route) => !documented.has(route))
const stale = [...documented].filter((route) => !real.has(route))

for (const route of missing) console.error(`Falta en la referencia: ${route}`)
for (const route of stale) console.error(`Está en la referencia pero no existe: ${route}`)
if (missing.length || stale.length) process.exit(1)
console.log(`OK: ${documented.size} operaciones documentadas, todas coinciden con server/api/.`)
