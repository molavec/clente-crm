-- Separa contacts.name en first_name / last_name conservando los datos:
-- la primera palabra es el nombre y el resto los apellidos (misma regla que al crear).
ALTER TABLE "contacts" ADD COLUMN "first_name" text;--> statement-breakpoint
ALTER TABLE "contacts" ADD COLUMN "last_name" text;--> statement-breakpoint
UPDATE "contacts" SET
  "first_name" = split_part(regexp_replace(btrim("name"), '\s+', ' ', 'g'), ' ', 1),
  "last_name" = nullif(substring(regexp_replace(btrim("name"), '\s+', ' ', 'g') from '^\S+ (.*)$'), '');--> statement-breakpoint
ALTER TABLE "contacts" ALTER COLUMN "first_name" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "contacts" DROP COLUMN "name";--> statement-breakpoint
ALTER TABLE "contacts" ADD COLUMN "name" text GENERATED ALWAYS AS (first_name || coalesce(' ' || last_name, '')) STORED NOT NULL;
