// Tipos comunes de los composables de datos (useDeals, useContacts, useCompanies…).

/** Opciones de carga que pueden variar entre quienes usan un mismo composable. */
export interface LoadOptions {
  /** false: no carga al crearse; se llama a `execute()` cuando haga falta (p. ej. al abrir un drawer). */
  immediate?: boolean
  /** false: solo en el cliente. */
  server?: boolean
  /** false: no recarga sola cuando cambia el id. */
  watch?: false
}

/** Cuerpo de un POST/PATCH: la API lo valida y responde con un mensaje legible. */
export type Payload = Record<string, unknown>
