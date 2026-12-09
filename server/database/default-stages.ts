// Etapas del pipeline sembrado por el seed. "Nuevo pipeline" usa las de la configuración
// general (deals.defaultStages, ver getNewPipelineStages) con Ganado y Perdido al final.
// Las de cierre (outcome) van al final: los botones Ganado/Perdido mueven a ellas.
// El color no se guarda: sale de outcome (ver stageBadgeClass en shared/utils/deal-options.ts).
export const DEFAULT_STAGES = [
  { name: 'Nuevo Lead', order: 1, outcome: null, probability: 10 },
  { name: 'Contactado', order: 2, outcome: null, probability: 30 },
  { name: 'Propuesta Enviada', order: 3, outcome: null, probability: 60 },
  { name: 'Ganado', order: 4, outcome: 'won', probability: 100 },
  { name: 'Perdido', order: 5, outcome: 'lost', probability: 0 },
] as const
