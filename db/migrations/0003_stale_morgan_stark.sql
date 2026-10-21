CREATE TYPE "public"."repas" AS ENUM('matin', 'midi', 'collation', 'soir');--> statement-breakpoint
CREATE TYPE "public"."source_aliment" AS ENUM('ciqual', 'off', 'perso');--> statement-breakpoint
CREATE TABLE "aliment_off" (
	"code" text PRIMARY KEY NOT NULL,
	"nom" text NOT NULL,
	"marque" text,
	"kcal" double precision NOT NULL,
	"proteines" double precision NOT NULL,
	"glucides" double precision NOT NULL,
	"lipides" double precision NOT NULL,
	"portion_g" double precision,
	"maj_a" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "aliment_perso" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" uuid NOT NULL,
	"nom" text NOT NULL,
	"kcal" double precision NOT NULL,
	"proteines" double precision NOT NULL,
	"glucides" double precision NOT NULL,
	"lipides" double precision NOT NULL,
	"portion_g" double precision,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "favori" (
	"account_id" uuid NOT NULL,
	"source" "source_aliment" NOT NULL,
	"ref" text NOT NULL,
	"nom" text NOT NULL,
	"detail" text,
	"kcal" double precision NOT NULL,
	"proteines" double precision NOT NULL,
	"glucides" double precision NOT NULL,
	"lipides" double precision NOT NULL,
	"portion_g" double precision,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "favori_account_id_source_ref_pk" PRIMARY KEY("account_id","source","ref")
);
--> statement-breakpoint
CREATE TABLE "ligne_repas" (
	"id" uuid PRIMARY KEY NOT NULL,
	"account_id" uuid NOT NULL,
	"jour" date NOT NULL,
	"repas" "repas" NOT NULL,
	"source" "source_aliment" NOT NULL,
	"ref" text NOT NULL,
	"nom" text NOT NULL,
	"quantite_g" double precision NOT NULL,
	"kcal" double precision NOT NULL,
	"proteines" double precision NOT NULL,
	"glucides" double precision NOT NULL,
	"lipides" double precision NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pesee" (
	"account_id" uuid NOT NULL,
	"jour" date NOT NULL,
	"poids_kg" double precision NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pesee_account_id_jour_pk" PRIMARY KEY("account_id","jour")
);
--> statement-breakpoint
CREATE TABLE "recherche_off" (
	"requete" text PRIMARY KEY NOT NULL,
	"codes" jsonb NOT NULL,
	"maj_a" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "aliment_perso" ADD CONSTRAINT "aliment_perso_account_id_user_account_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."user_account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "favori" ADD CONSTRAINT "favori_account_id_user_account_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."user_account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ligne_repas" ADD CONSTRAINT "ligne_repas_account_id_user_account_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."user_account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pesee" ADD CONSTRAINT "pesee_account_id_user_account_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."user_account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "aliment_perso_account_idx" ON "aliment_perso" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "ligne_repas_account_jour_idx" ON "ligne_repas" USING btree ("account_id","jour");--> statement-breakpoint
CREATE INDEX "ligne_repas_account_created_idx" ON "ligne_repas" USING btree ("account_id","created_at");