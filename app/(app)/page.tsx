import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BilanEnAttente } from "@/components/bilan/BilanEnAttente";
import { PeseeDuMatin } from "@/components/journal/PeseeDuMatin";
import { MacrosDuJour, ResteDuJour } from "@/components/journal/ResteDuJour";
import { SeanceDuJour } from "@/components/seance/SeanceDuJour";
import { PageHeader } from "@/components/shared/PageHeader";
import { LIBELLE_OBJECTIF } from "@/lib/nutrition";
import { getAccountTimezone, requireAccountId } from "@/lib/server/current-user";
import { bilanEnAttente } from "@/lib/server/services/bilan.service";
import { getResumeDuJour } from "@/lib/server/services/journal.service";
import { getCiblesDuJour } from "@/lib/server/services/profil.service";
import { getEtatSeance } from "@/lib/server/services/seance.service";

export const metadata: Metadata = { title: "Aujourd'hui" };

// Aujourd'hui : ce qu'il reste à manger, les macros et le calcul dans le cadran ; la pesée du matin, la séance du jour.
// Au pouce, pesée et séance remontent sous le cadran (au-dessus du pli), le rappel du bilan suit ; au bureau, la colonne
// de droite porte aussi le détail des macros.
export default async function TodayPage() {
  const accountId = await requireAccountId();
  const [jour, timezone, seance, resume, attente] = await Promise.all([
    getCiblesDuJour(accountId),
    getAccountTimezone(accountId),
    getEtatSeance(accountId),
    getResumeDuJour(accountId),
    bilanEnAttente(accountId),
  ]);
  if (!jour) redirect("/onboarding/profil");
  const date = new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: timezone });
  return (
    <div className="grid gap-6 cascade aujourdhui">
      <PageHeader
        title="Aujourd'hui"
        description={`${date} · ${LIBELLE_OBJECTIF[jour.profil.objectif].nom}`}
        mesure={resume.total.kcal / jour.cibles.kcal}
        action={
          <Link href="/profil" className="calcul__bouton">
            Profil
          </Link>
        }
      />
      <div className="aujourdhui__colonne aujourdhui__colonne--jour">
        <ResteDuJour cibles={jour.cibles} mange={resume.total} nbLignes={resume.nbLignes} />
      </div>
      <div className="aujourdhui__colonne aujourdhui__colonne--cote">
        {attente ? (
          <div className="aujourdhui__bilan">
            <BilanEnAttente dimanche={attente} />
          </div>
        ) : null}
        <PeseeDuMatin jour={resume.jour} peseeKg={resume.peseeKg} suggestionKg={jour.profil.poidsKg} />
        <SeanceDuJour etat={seance} />
        <MacrosDuJour cibles={jour.cibles} mange={resume.total} />
      </div>
    </div>
  );
}
