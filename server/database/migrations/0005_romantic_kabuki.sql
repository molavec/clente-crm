-- Varios correos y teléfonos por contacto: listas jsonb [{ value, label }].
-- Se conservan los datos actuales como el principal de cada lista; email y phone
-- pasan a ser columnas generadas con el primero de cada lista.
ALTER TABLE "contacts" ADD COLUMN "emails" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "contacts" ADD COLUMN "phones" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
UPDATE "contacts" SET
  "emails" = CASE WHEN nullif(btrim("email"), '') IS NULL THEN '[]'::jsonb
    ELSE jsonb_build_array(jsonb_build_object('value', btrim("email"), 'label', 'work')) END,
  "phones" = CASE WHEN nullif(btrim("phone"), '') IS NULL THEN '[]'::jsonb
    ELSE jsonb_build_array(jsonb_build_object('value', btrim("phone"), 'label', 'mobile')) END;--> statement-breakpoint
ALTER TABLE "contacts" DROP COLUMN "email";--> statement-breakpoint
ALTER TABLE "contacts" ADD COLUMN "email" text GENERATED ALWAYS AS (emails -> 0 ->> 'value') STORED;--> statement-breakpoint
ALTER TABLE "contacts" DROP COLUMN "phone";--> statement-breakpoint
ALTER TABLE "contacts" ADD COLUMN "phone" text GENERATED ALWAYS AS (phones -> 0 ->> 'value') STORED;
