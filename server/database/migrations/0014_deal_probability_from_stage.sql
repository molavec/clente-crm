-- La probabilidad del deal es null mientras hereda la de su etapa; solo se guarda si se edita a mano.
-- Las que coinciden con la de la etapa vuelven a heredar (el valor efectivo no cambia).
UPDATE "deals" d SET "probability" = NULL
FROM "stages" s
WHERE d."stage_id" = s."id" AND d."probability" = s."probability";
