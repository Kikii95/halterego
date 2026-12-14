import type { Metadata } from "next";
import { ProfilForm } from "@/components/profil/ProfilForm";
import { ReglageCible } from "@/components/profil/ReglageCible";
import { TourBras } from "@/components/profil/TourBras";
import { Planning, PlanningVide } from "@/components/seance/Planning";
import { PageHeader } from "@/components/shared/PageHeader";
import { getAccountTimezone, requireAccountId } from "@/lib/server/current-user";
import { vueDeLaSemaine } from "@/lib/server/services/planning.service";
import { getCiblesDuJour } from "@/lib/server/services/profil.service";
import { reglageDuProfil } from "@/lib/server/services/cibles.service";

export const metadata: Metadata = { title: "Profil" };

// Le profil fixe les cibles ; la cible se règle ici à la main (avec le bonus des jours de séance), le tour de bras aussi.
// Le planning de la semaine (une journée du programme actif ou le repos par jour) suit, indépendant du profil.
// Les réglages ne s'affichent qu'une fois le profil rempli : sans profil, il n'y a pas de cible à régler.
export default async function ProfilPage() {
  const accountId = await requireAccountId();
  const [jour, timezone, semaine] = await Promise.all([getCiblesDuJour(accountId), getAccountTimezone(accountId), vueDeLaSemaine(accountId)]);
  const reglage = jour ? reglageDuProfil(jour.profil) : null;
  return (
    <div className="grid gap-6">
      <PageHeader title="Profil" description="Ce qui fixe tes cibles" />
      <ProfilForm initial={jour?.profil ?? null} timezone={timezone} suite="/" libelleBouton="Mettre à jour mes cibles" reglage={reglage}>
        {jour && reglage ? (
          <>
            <ReglageCible key={JSON.stringify(reglage)} reglage={reglage} cibleCalculeeKcal={jour.cibles.cibleCalculeeKcal} />
            <TourBras key={jour.profil.tourBrasCm ?? "vide"} valeurCm={jour.profil.tourBrasCm} />
          </>
        ) : null}
      </ProfilForm>
      {semaine ? <Planning programmeId={semaine.programmeId} programmeNom={semaine.programmeNom} journees={semaine.jours} bande={semaine.bande} /> : <PlanningVide />}
    </div>
  );
}
