// Etapas con las que nace cada pipeline (el seed y "Nuevo pipeline" las usan).
// Las de cierre (outcome) van al final: los botones Ganado/Perdido mueven a ellas.
// El color no se guarda: sale de outcome (ver stageBadgeClass en shared/utils/deal-options.ts).
export const DEFAULT_STAGES = [
  { name: 'Nuevo Lead', order: 1, outcome: null },
  { name: 'Contactado', order: 2, outcome: null },
  { name: 'Propuesta Enviada', order: 3, outcome: null },
  { name: 'Ganado', order: 4, outcome: 'won' },
  { name: 'Perdido', order: 5, outcome: 'lost' },
] as const
