import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Carnet } from "@/components/seance/Carnet";
import { jourCalendaire } from "@/lib/nutrition";
import { aUneVersionMaison, dureeEstimeeMin, jourDuLieu, planJour, programme, type JourProgramme } from "@/lib/training";
import { CadreVitrine } from "../CadreVitrine";
import { HISTORIQUE_EXEMPLE } from "../donnees";
import { CATALOGUE_PARITE, JOUR_AVEC_MAISON, JOUR_PARITE } from "../donnees-parite";

export const metadata: Metadata = { title: "Vitrine · carnet", robots: { index: false, follow: false } };

const SERIE_MAISON = { id: "00000000-0000-4000-8000-000000000001", exerciceId: "pompes", position: 0, numero: 1, chargeKg: 0, reps: 12, faiteA: "2026-12-14T18:05:00Z" };

function listes(jour: JourProgramme) {
  const exercices = planJour(jour, HISTORIQUE_EXEMPLE, { catalogue: CATALOGUE_PARITE });
  const maison = aUneVersionMaison(jour) ? planJour(jourDuLieu(jour, true), HISTORIQUE_EXEMPLE, { catalogue: CATALOGUE_PARITE, maison: true }) : null;
  return { exercices, dureeMin: dureeEstimeeMin(exercices), exercicesMaison: maison, dureeMinMaison: maison ? dureeEstimeeMin(maison) : null };
}

// Le vrai carnet sur un historique d'exemple, pour les captures. Les écritures restent dans la file locale.
// `?parite` : la journée qui réunit supersets, variante, case à cocher, zones et exercice en secondes.
// `?lieu=` : `eteint` (interrupteur à gauche), `maison` (allumé), `fige` (séance maison commencée), `sans` (journée sans version maison).
export default async function VitrineCarnetPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  if (process.env.VERCEL_ENV === "production") notFound();
  const recherche = await searchParams;
  const parite = "parite" in recherche;
  const lieu = recherche.lieu;
  const prog = programme("full-body-3");
  const jour = lieu ? JOUR_AVEC_MAISON : parite ? JOUR_PARITE : prog?.jours[0];
  if (!prog || !jour) notFound();
  const base = lieu === "sans" ? { ...jour, maison: null } : jour;
  const l = listes(lieu ? base : jour);
  const aujourdHui = jourCalendaire("Europe/Paris");
  const fige = lieu === "fige";
  const enCours = fige ? { id: "seance-demo", debutA: "2026-12-14T18:00:00Z", notes: null, series: [SERIE_MAISON] } : null;
  return (
    <CadreVitrine actif="Séance">
      <Carnet
        init={{ programmeId: prog.id, jourId: jour.id, date: aujourdHui, aujourdHui, ...l, maison: fige || lieu === "maison", enCours }}
        titre={jour.nom}
        programmeNom={prog.nom}
      />
    </CadreVitrine>
  );
}
