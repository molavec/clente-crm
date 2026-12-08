-- Varios contactos por deal: deal_contacts reemplaza a deals.contact_id.
CREATE TABLE "deal_contacts" (
	"deal_id" uuid NOT NULL,
	"contact_id" uuid NOT NULL,
	"is_primary" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "deal_contacts_deal_id_contact_id_pk" PRIMARY KEY("deal_id","contact_id")
);
--> statement-breakpoint
ALTER TABLE "deals" DROP CONSTRAINT "deals_contact_id_contacts_id_fk";
--> statement-breakpoint
DROP INDEX "deals_contact_id_idx";--> statement-breakpoint
ALTER TABLE "deal_contacts" ADD CONSTRAINT "deal_contacts_deal_id_deals_id_fk" FOREIGN KEY ("deal_id") REFERENCES "public"."deals"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "deal_contacts" ADD CONSTRAINT "deal_contacts_contact_id_contacts_id_fk" FOREIGN KEY ("contact_id") REFERENCES "public"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "deal_contacts_primary_idx" ON "deal_contacts" USING btree ("deal_id") WHERE "deal_contacts"."is_primary";--> statement-breakpoint
CREATE INDEX "deal_contacts_contact_id_idx" ON "deal_contacts" USING btree ("contact_id");--> statement-breakpoint
-- El contacto actual de cada deal pasa a ser su contacto principal
INSERT INTO "deal_contacts" ("deal_id", "contact_id", "is_primary")
  SELECT "id", "contact_id", true FROM "deals" WHERE "contact_id" IS NOT NULL;--> statement-breakpoint
ALTER TABLE "deals" DROP COLUMN "contact_id";