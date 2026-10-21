CREATE TABLE "programme_actif" (
	"account_id" uuid PRIMARY KEY NOT NULL,
	"programme_id" text NOT NULL,
	"choisi_a" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "seance" (
	"id" uuid PRIMARY KEY NOT NULL,
	"account_id" uuid NOT NULL,
	"programme_id" text NOT NULL,
	"jour_id" text NOT NULL,
	"debut_a" timestamp with time zone NOT NULL,
	"fin_a" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "serie" (
	"id" uuid PRIMARY KEY NOT NULL,
	"seance_id" uuid NOT NULL,
	"account_id" uuid NOT NULL,
	"exercice_id" text NOT NULL,
	"position" integer NOT NULL,
	"numero" integer NOT NULL,
	"charge_kg" double precision NOT NULL,
	"reps" integer NOT NULL,
	"faite_a" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "programme_actif" ADD CONSTRAINT "programme_actif_account_id_user_account_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."user_account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "seance" ADD CONSTRAINT "seance_account_id_user_account_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."user_account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "serie" ADD CONSTRAINT "serie_seance_id_seance_id_fk" FOREIGN KEY ("seance_id") REFERENCES "public"."seance"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "serie" ADD CONSTRAINT "serie_account_id_user_account_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."user_account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "seance_account_debut_idx" ON "seance" USING btree ("account_id","debut_a");--> statement-breakpoint
CREATE INDEX "serie_seance_idx" ON "serie" USING btree ("seance_id");--> statement-breakpoint
CREATE INDEX "serie_account_exercice_idx" ON "serie" USING btree ("account_id","exercice_id","faite_a");