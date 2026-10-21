import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Carnet } from "@/components/seance/Carnet";
import { requireAccountId } from "@/lib/server/current-user";
import { getEtatSeance } from "@/lib/server/services/seance.service";

export const metadata: Metadata = { title: "Séance" };

// La séance du jour : la suivante du programme, ou celle en cours (reprise). Le carnet tient hors ligne.
export default async function SeancePage() {
  const accountId = await requireAccountId();
  const etat = await getEtatSeance(accountId);
  if (!etat.programme) redirect("/seance/programme");
  const init = { programmeId: etat.programme.id, jourId: etat.jour.id, exercices: etat.exercices, enCours: etat.enCours };
  return <Carnet init={init} titre={etat.jour.nom} programmeNom={etat.semaineAllegee ? `${etat.programme.nom} · semaine allégée` : etat.programme.nom} dureeMin={etat.dureeMin} />;
}
