import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BandeSemaine } from "@/components/seance/BandeSemaine";
import { Carnet } from "@/components/seance/Carnet";
import { isAppError } from "@/core/errors";
import { jourCalendaire } from "@/lib/nutrition";
import { jourChoisiValide } from "@/lib/training";
import { getAccountTimezone, requireAccountId } from "@/lib/server/current-user";
import { vueDeLaSemaine } from "@/lib/server/services/planning.service";
import { getEtatSeance } from "@/lib/server/services/seance.service";

export const metadata: Metadata = { title: "Séance" };

// La séance du jour : la suivante du programme, ou celle en cours (reprise) ; `?date=AAAA-MM-JJ` note une séance après coup.
// Le carnet tient hors ligne. Une date hors plage ramène à aujourd'hui.
export default async function SeancePage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const accountId = await requireAccountId();
  const { date } = await searchParams;
  const aujourdHui = jourCalendaire(await getAccountTimezone(accountId));
  if (date && !jourChoisiValide(date, aujourdHui)) redirect("/seance");
  const etat = await getEtatSeance(accountId, new Date(), date ? { date } : {}).catch((erreur: unknown) => {
    if (isAppError(erreur) && erreur.code === "validation_error") return null;
    throw erreur;
  });
  if (!etat) redirect("/seance");
  if (!etat.programme) redirect("/seance/programme");
  const init = {
    programmeId: etat.programme.id,
    jourId: etat.jour.id,
    date: etat.date,
    aujourdHui,
    exercices: etat.exercices,
    dureeMin: etat.dureeMin,
    maison: etat.maison,
    exercicesMaison: etat.exercicesMaison,
    dureeMinMaison: etat.dureeMinMaison,
    enCours: etat.enCours,
  };
  const vue = await vueDeLaSemaine(accountId);
  const bande = vue ? <BandeSemaine bande={vue.bande} programmeId={vue.programmeId} journees={vue.jours} aujourdHui={vue.aujourdHui} jourAffiche={etat.date} /> : null;
  const programmeNom = etat.semaineAllegee ? `${etat.programme.nom} · semaine allégée` : etat.programme.nom;
  return <Carnet init={init} titre={etat.jour.nom} programmeNom={programmeNom} bande={bande} />;
}
