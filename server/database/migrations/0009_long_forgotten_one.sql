-- Etapas de cierre (ganado/perdido) para los botones Ganado y Perdido del deal.
ALTER TABLE "stages" ADD COLUMN "outcome" text;--> statement-breakpoint
CREATE UNIQUE INDEX "stages_outcome_idx" ON "stages" USING btree ("outcome");--> statement-breakpoint
ALTER TABLE "stages" ADD CONSTRAINT "stages_outcome_valid" CHECK ("stages"."outcome" in ('won', 'lost'));--> statement-breakpoint
-- Etapas existentes: se reconocen por su nombre (las que crea el seed)
UPDATE "stages" SET "outcome" = 'won' WHERE lower(btrim("name")) = 'ganado';--> statement-breakpoint
UPDATE "stages" SET "outcome" = 'lost' WHERE lower(btrim("name")) = 'perdido';
