-- Varios correos y teléfonos por empresa (sin tipo): listas text[].
-- Se conservan los datos actuales como el principal; email y phone pasan a ser
-- columnas generadas con el primero de cada lista.
ALTER TABLE "companies" ADD COLUMN "emails" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "companies" ADD COLUMN "phones" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
UPDATE "companies" SET
  "emails" = CASE WHEN nullif(btrim("email"), '') IS NULL THEN '{}'::text[] ELSE ARRAY[btrim("email")] END,
  "phones" = CASE WHEN nullif(btrim("phone"), '') IS NULL THEN '{}'::text[] ELSE ARRAY[btrim("phone")] END;--> statement-breakpoint
ALTER TABLE "companies" DROP COLUMN "email";--> statement-breakpoint
ALTER TABLE "companies" ADD COLUMN "email" text GENERATED ALWAYS AS (emails[1]) STORED;--> statement-breakpoint
ALTER TABLE "companies" DROP COLUMN "phone";--> statement-breakpoint
ALTER TABLE "companies" ADD COLUMN "phone" text GENERATED ALWAYS AS (phones[1]) STORED;
