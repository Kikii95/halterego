CREATE TABLE "exercice_perso" (
	"account_id" uuid NOT NULL,
	"id" text NOT NULL,
	"nom" text NOT NULL,
	"primaires" jsonb NOT NULL,
	"secondaires" jsonb NOT NULL,
	"materiel" text NOT NULL,
	"polyarticulaire" boolean NOT NULL,
	"unite" text DEFAULT 'reps' NOT NULL,
	"a_cocher" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "exercice_perso_account_id_id_pk" PRIMARY KEY("account_id","id")
);
--> statement-breakpoint
CREATE TABLE "planning_jour" (
	"account_id" uuid NOT NULL,
	"programme_id" text NOT NULL,
	"jour_semaine" smallint NOT NULL,
	"jour_id" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "planning_jour_account_id_programme_id_jour_semaine_pk" PRIMARY KEY("account_id","programme_id","jour_semaine")
);
--> statement-breakpoint
CREATE TABLE "programme_perso" (
	"account_id" uuid NOT NULL,
	"id" text NOT NULL,
	"nom" text NOT NULL,
	"description" text NOT NULL,
	"seances_par_semaine" integer NOT NULL,
	"jours" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "programme_perso_account_id_id_pk" PRIMARY KEY("account_id","id")
);
--> statement-breakpoint
CREATE TABLE "produit_stock" (
	"id" uuid PRIMARY KEY NOT NULL,
	"account_id" uuid NOT NULL,
	"nom" text NOT NULL,
	"quantite" text NOT NULL,
	"categorie" text NOT NULL,
	"kcal" double precision NOT NULL,
	"proteines" double precision NOT NULL,
	"unite" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "seance_a_proposer" (
	"account_id" uuid NOT NULL,
	"id" text NOT NULL,
	"titre" text NOT NULL,
	"contenu" jsonb NOT NULL,
	"cree_a" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "seance_a_proposer_account_id_id_pk" PRIMARY KEY("account_id","id")
);
--> statement-breakpoint
ALTER TABLE "ligne_repas" ALTER COLUMN "glucides" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "ligne_repas" ALTER COLUMN "lipides" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "profil" ADD COLUMN "kcal_manuelle" integer;--> statement-breakpoint
ALTER TABLE "profil" ADD COLUMN "proteines_manuelles_g" integer;--> statement-breakpoint
ALTER TABLE "profil" ADD COLUMN "bonus_seance_kcal" integer;--> statement-breakpoint
ALTER TABLE "profil" ADD COLUMN "tour_bras_cm" double precision;--> statement-breakpoint
ALTER TABLE "seance" ADD COLUMN "notes" text;--> statement-breakpoint
ALTER TABLE "exercice_perso" ADD CONSTRAINT "exercice_perso_account_id_user_account_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."user_account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "planning_jour" ADD CONSTRAINT "planning_jour_account_id_user_account_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."user_account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "programme_perso" ADD CONSTRAINT "programme_perso_account_id_user_account_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."user_account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "produit_stock" ADD CONSTRAINT "produit_stock_account_id_user_account_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."user_account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "seance_a_proposer" ADD CONSTRAINT "seance_a_proposer_account_id_user_account_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."user_account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "produit_stock_account_idx" ON "produit_stock" USING btree ("account_id","categorie");--> statement-breakpoint
CREATE INDEX "seance_a_proposer_account_cree_idx" ON "seance_a_proposer" USING btree ("account_id","cree_a");--> statement-breakpoint
ALTER TABLE "ligne_repas" ADD CONSTRAINT "ligne_repas_libre_100g" CHECK ("ligne_repas"."source"::text <> 'libre' OR "ligne_repas"."quantite_g" = 100);