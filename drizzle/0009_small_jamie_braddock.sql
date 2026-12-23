CREATE TABLE "admin_roles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"permissions" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "admin_roles_name_unique" UNIQUE("name")
);
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "is_super_admin" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "role_id" uuid;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_role_id_admin_roles_id_fk" FOREIGN KEY ("role_id") REFERENCES "public"."admin_roles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
INSERT INTO "admin_roles" ("name", "description", "permissions") VALUES
('Full access', 'Everything, without control over the super admin', '["reports.view","orders.view","orders.manage","orders.export","products.manage","categories.manage","reviews.manage","coupons.manage","customers.view","customers.reset","settings.manage","admins.manage"]'),
('Order manager', 'Handles orders and customer questions', '["orders.view","orders.manage","customers.view"]'),
('Catalog manager', 'Looks after products, categories and reviews', '["products.manage","categories.manage","reviews.manage"]');
--> statement-breakpoint
UPDATE "users" SET "is_super_admin" = true WHERE "id" = (SELECT "id" FROM "users" WHERE "role" = 'admin' ORDER BY "created_at" LIMIT 1);
