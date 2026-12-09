// Colores de las etapas de un pipeline (no se guardan en la base: se calculan).
import type { StageOutcome } from '../types/crm'
import { stageTone } from './deal-options'

/** Verde de la primera etapa abierta: % de --color-success mezclado con blanco. */
const STAGE_START_PCT = 40

/**
 * Color CSS de cada etapa (id → color). Las abiertas, en su orden, van de un verde
 * claro al verde de Ganado, repartidas según cuántas haya; Ganado es el verde pleno
 * y Perdido el rojo. Con color-mix sobre las variables del tema, sigue claro/oscuro.
 */
export function stageColors(stages: { id: string, outcome: StageOutcome }[]) {
  const open = stages.filter((s) => !s.outcome)
  const colors: Record<string, string> = {}
  open.forEach((stage, i) => {
    // La última abierta queda cerca de Ganado sin llegar a él
    const pct = Math.round(STAGE_START_PCT + ((100 - STAGE_START_PCT) * i) / open.length)
    colors[stage.id] = `color-mix(in oklab, var(--color-success) ${pct}%, white)`
  })
  for (const stage of stages) {
    if (stage.outcome) colors[stage.id] = `var(--color-${stageTone(stage.outcome)})`
  }
  return colors
}

/**
 * Estilo de un badge de etapa con su color calculado (fondo pleno y texto oscuro).
 * Sin color conocido (p. ej. no se tiene la lista de etapas) se usa stageBadgeClass.
 */
export function stageBadgeStyle(color: string | undefined, outcome: StageOutcome) {
  if (!color) return {}
  const text = outcome === 'lost' ? 'var(--color-error-content)' : 'var(--color-success-content)'
  return { background: color, borderColor: color, color: text }
}
