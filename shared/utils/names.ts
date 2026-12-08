// Utilidades de nombres de persona y búsqueda de texto (auto-importadas en app y server).

export interface PersonName {
  firstName: string
  lastName: string | null
}

const words = (text: string) => text.trim().split(/\s+/).filter(Boolean)

/** Une las palabras de un tramo; null si queda vacío. */
const joinWords = (list: string[]) => (list.length ? list.join(' ') : null)

/**
 * Nombre completo → nombre + apellidos, al crear:
 * la primera palabra es el nombre y el resto los apellidos.
 * "María José Soto" → { firstName: "María", lastName: "José Soto" }
 */
export function splitFullName(full: string): PersonName {
  const [first = '', ...rest] = words(full)
  return { firstName: first, lastName: joinWords(rest) }
}

// Partículas que en español (y otros idiomas) van en minúscula dentro del nombre:
// "María de los Ángeles", "Juan de la Fuente", "Ludwig van Beethoven"
const NAME_PARTICLES = new Set(['de', 'del', 'la', 'las', 'lo', 'los', 'y', 'e', 'da', 'das', 'do', 'dos', 'di', 'van', 'von', 'der', 'den'])

/**
 * Pone en mayúscula la inicial de cada palabra que el usuario escribió en
 * minúscula, también tras guion o apóstrofo ("ana-maría" → "Ana-María",
 * "o'brien" → "O'Brien"). No toca lo que ya trae mayúsculas ("McDonald", "DJ")
 * y deja en minúscula las partículas ("de la", "del"…) salvo al inicio del nombre.
 */
export function capitalizeName(text: string, { atStart = true } = {}) {
  return words(text)
    .map((word, i) => {
      if (NAME_PARTICLES.has(word) && !(atStart && i === 0)) return word
      return word.replace(/(^|[-'’])(\p{Ll})/gu, (_, sep: string, letter: string) => sep + letter.toLocaleUpperCase('es'))
    })
    .join(' ')
}

/** Capitaliza nombre y apellidos (los apellidos nunca son inicio del nombre completo). */
export function capitalizePersonName({ firstName, lastName }: PersonName): PersonName {
  return {
    firstName: capitalizeName(firstName),
    lastName: lastName ? capitalizeName(lastName, { atStart: false }) : lastName,
  }
}

/** Nombre completo para mostrar (igual que la columna generada `name`). */
export function fullName({ firstName, lastName }: PersonName) {
  return lastName ? `${firstName} ${lastName}` : firstName
}

/**
 * Reparte un nombre completo editado entre nombre y apellidos según *dónde* se
 * editó. Se compara el texto anterior con el nuevo (prefijo y sufijo comunes)
 * para aislar el tramo cambiado y se sigue el espacio que separaba nombre y
 * apellidos:
 *
 * - Cambio antes del espacio → cambia el nombre    ("Juan Pérez" → "Juanito Pérez")
 * - Cambio después           → cambian los apellidos ("Juan Pérez" → "Juan Pérez Soto")
 * - Palabra nueva justo junto al separador → se suma al nombre, como segundo
 *   nombre ("Juan Pérez" → "Juan Carlos Pérez"); un segundo apellido se escribe al final.
 * - Si el cambio pisa el separador (p. ej. se reescribió todo), se conserva la
 *   cantidad de palabras del nombre anterior, dejando al menos una para apellidos.
 *
 * Sin apellidos previos se aplica la regla de creación (primera palabra = nombre).
 */
export function resplitFullName(prev: PersonName, next: string): PersonName {
  const nextWords = words(next)
  if (nextWords.length <= 1 || !prev.lastName) return splitFullName(next)

  const old = fullName(prev)
  const sep = prev.firstName.length // índice del espacio separador en `old`

  const delta = next.length - old.length
  const prefixLen = (max: number) => {
    let n = 0
    while (n < max && old[n] === next[n]) n++
    return n
  }
  const suffixLen = (max: number) => {
    let n = 0
    while (n < max && old[old.length - 1 - n] === next[next.length - 1 - n]) n++
    return n
  }
  const shortest = Math.min(old.length, next.length)

  /** Índice de corte en `next` para el tramo cambiado old[p, oldEnd), o null si pisa el separador. */
  const cutFor = (p: number, s: number): number | null => {
    const oldEnd = old.length - s
    if (oldEnd <= sep) return sep + delta // el cambio quedó del lado del nombre
    if (p <= sep) return null
    // Palabra(s) completas insertadas justo tras el separador → segundo nombre
    const inserted = next.slice(p, next.length - s)
    const wordAtSeparator = p === sep + 1 && oldEnd === p && /\S\s+$/.test(inserted)
    return wordAtSeparator ? sep + delta : sep
  }

  // Un mismo cambio admite dos alineaciones (prefijo primero o sufijo primero):
  // "Juan Carlos Pérez" → "Juan Pérez" borra "Carlos " o " Carlos". Se prueban ambas.
  const p1 = prefixLen(shortest)
  const s2 = suffixLen(shortest)
  for (const [p, s] of [[p1, suffixLen(shortest - p1)], [prefixLen(shortest - s2), s2]] as const) {
    const cut = cutFor(p, s)
    if (cut === null) continue
    const firstName = joinWords(words(next.slice(0, cut)))
    if (firstName) return { firstName, lastName: joinWords(words(next.slice(cut))) }
  }

  // El separador se editó: conserva cuántas palabras tenía el nombre
  const firstCount = Math.min(Math.max(words(prev.firstName).length, 1), nextWords.length - 1)
  return {
    firstName: nextWords.slice(0, firstCount).join(' '),
    lastName: joinWords(nextWords.slice(firstCount)),
  }
}

/** Minúsculas y sin tildes/diacríticos: "Pérez" → "perez". */
export function normalizeText(text: string | null | undefined) {
  return (text ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}

/**
 * Búsqueda por palabras: cada palabra de la consulta debe aparecer en alguno
 * de los campos, sin importar mayúsculas, tildes ni el orden.
 * "perez jose" encuentra a "José Pérez".
 */
export function matchesSearch(query: string, fields: (string | null | undefined)[]) {
  const terms = words(normalizeText(query))
  if (terms.length === 0) return true
  const haystack = normalizeText(fields.filter(Boolean).join(' '))
  return terms.every((t) => haystack.includes(t))
}
