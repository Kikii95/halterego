CREATE TABLE "bilan" (
	"account_id" uuid NOT NULL,
	"jour" date NOT NULL,
	"tendance_kg" double precision,
	"depense_mesuree" integer,
	"depense_retenue" integer NOT NULL,
	"kcal" integer NOT NULL,
	"proteines_g" integer NOT NULL,
	"lipides_g" integer NOT NULL,
	"glucides_g" integer NOT NULL,
	"fatigue" boolean DEFAULT false NOT NULL,
	"semaine_allegee" boolean DEFAULT false NOT NULL,
	"etapes" jsonb NOT NULL,
	"explication" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "bilan_account_id_jour_pk" PRIMARY KEY("account_id","jour")
);
--> statement-breakpoint
ALTER TABLE "bilan" ADD CONSTRAINT "bilan_account_id_user_account_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."user_account"("id") ON DELETE cascade ON UPDATE no action;