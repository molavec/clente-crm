-- Varios pipelines: cada etapa pertenece a uno. Las etapas existentes pasan al
-- "Pipeline principal" (creado aquí si ya hay etapas) y la regla de una sola
-- etapa ganado/perdido pasa a ser por pipeline.
CREATE TABLE "pipelines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"order" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
DROP INDEX "stages_outcome_idx";--> statement-breakpoint
ALTER TABLE "stages" ADD COLUMN "pipeline_id" uuid;--> statement-breakpoint
INSERT INTO "pipelines" ("name", "order") SELECT 'Pipeline principal', 1 WHERE EXISTS (SELECT 1 FROM "stages");--> statement-breakpoint
UPDATE "stages" SET "pipeline_id" = (SELECT "id" FROM "pipelines" ORDER BY "order" LIMIT 1);--> statement-breakpoint
ALTER TABLE "stages" ALTER COLUMN "pipeline_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "stages" ADD CONSTRAINT "stages_pipeline_id_pipelines_id_fk" FOREIGN KEY ("pipeline_id") REFERENCES "public"."pipelines"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "stages_pipeline_outcome_idx" ON "stages" USING btree ("pipeline_id","outcome");--> statement-breakpoint
CREATE INDEX "stages_pipeline_id_idx" ON "stages" USING btree ("pipeline_id");
