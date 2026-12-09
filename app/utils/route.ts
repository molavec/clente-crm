// Ayudas para leer la URL y armar enlaces internos.
import type { LocationQueryValue } from 'vue-router'

/** Un parámetro de la query como texto (null si falta o viene repetido). */
export const queryString = (value: LocationQueryValue | LocationQueryValue[] | undefined) =>
  typeof value === 'string' ? value : null

/** Tablero de un pipeline. */
export const boardPath = (pipelineId: string) => `/deals?pipeline=${pipelineId}`
