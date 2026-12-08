// Ayudas para mostrar etapas agrupadas por pipeline (p. ej. en un <select> con <optgroup>).

/** Etapas agrupadas por pipeline, en el orden de los pipelines; omite los que no tienen etapas. */
export const groupStagesByPipeline = <S extends { pipelineId: string }>(pipelines: { id: string, name: string }[], stages: S[]) =>
  pipelines
    .map((p) => ({ id: p.id, name: p.name, stages: stages.filter((s) => s.pipelineId === p.id) }))
    .filter((g) => g.stages.length > 0)
