ALTER TABLE "stages" ADD COLUMN "probability" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "stages" ADD CONSTRAINT "stages_probability_range" CHECK ("stages"."probability" between 0 and 100);--> statement-breakpoint
-- Valores iniciales: Ganado 100, Perdido 0 y las abiertas repartidas según su orden (múltiplos de 5)
UPDATE "stages" SET "probability" = 100 WHERE "outcome" = 'won';--> statement-breakpoint
UPDATE "stages" s SET "probability" = r.p
FROM (
  SELECT "id", (round(100.0 * row_number() OVER w / (count(*) OVER (PARTITION BY "pipeline_id") + 1) / 5) * 5)::int AS p
  FROM "stages" WHERE "outcome" IS NULL
  WINDOW w AS (PARTITION BY "pipeline_id" ORDER BY "order")
) r
WHERE s."id" = r."id";
