-- Deal: probabilidad, cierre estimado, responsable, origen y etiquetas; empresa: tamaño.
ALTER TABLE "companies" ADD COLUMN "size" text;--> statement-breakpoint
ALTER TABLE "deals" ADD COLUMN "probability" integer;--> statement-breakpoint
ALTER TABLE "deals" ADD COLUMN "expected_close_date" date;--> statement-breakpoint
ALTER TABLE "deals" ADD COLUMN "owner_id" uuid;--> statement-breakpoint
ALTER TABLE "deals" ADD COLUMN "source" text;--> statement-breakpoint
ALTER TABLE "deals" ADD COLUMN "tags" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "deals" ADD CONSTRAINT "deals_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "deals_owner_id_idx" ON "deals" USING btree ("owner_id");--> statement-breakpoint
ALTER TABLE "deals" ADD CONSTRAINT "deals_probability_range" CHECK ("deals"."probability" between 0 and 100);--> statement-breakpoint
-- Deals existentes: responsable = el primer usuario persona (no de sistema)
UPDATE "deals" SET "owner_id" = (SELECT "id" FROM "users" WHERE NOT "is_system" ORDER BY "created_at" LIMIT 1);
