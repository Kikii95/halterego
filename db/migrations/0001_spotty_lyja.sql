CREATE TYPE "public"."activite" AS ENUM('sedentaire', 'legere', 'moderee', 'elevee', 'intense');--> statement-breakpoint
CREATE TYPE "public"."objectif" AS ENUM('seche', 'maintien', 'masse');--> statement-breakpoint
CREATE TYPE "public"."sexe" AS ENUM('homme', 'femme');--> statement-breakpoint
CREATE TABLE "profil" (
	"account_id" uuid PRIMARY KEY NOT NULL,
	"sexe" "sexe" NOT NULL,
	"naissance" date NOT NULL,
	"taille_cm" double precision NOT NULL,
	"poids_kg" double precision NOT NULL,
	"masse_grasse_pct" double precision,
	"activite" "activite" NOT NULL,
	"objectif" "objectif" NOT NULL,
	"rythme_pct_semaine" double precision,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "profil" ADD CONSTRAINT "profil_account_id_user_account_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."user_account"("id") ON DELETE cascade ON UPDATE no action;