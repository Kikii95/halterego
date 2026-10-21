import Link from "next/link";
import type { EtatSeance } from "@/lib/server/services/seance.service";

// La surface « Séance du jour » de l'écran Aujourd'hui (HANDOFF) : nom, durée, et l'entrée vers le carnet.

export function SeanceDuJour({ etat }: { etat: EtatSeance }) {
  if (!etat.programme) {
    return (
      <section className="surface seance-jour" data-lueur>
        <span className="libelle">Séance du jour</span>
        <p className="seance-jour__nom">Aucun programme choisi</p>
        <Link href="/seance/programme" className="seance-jour__lien seance-jour__lien--principal">Choisir un programme</Link>
      </section>
    );
  }
  const enCours = !!etat.enCours;
  return (
    <section className="surface seance-jour" data-lueur>
      <span className="libelle">{enCours ? "Séance en cours" : "Séance du jour"} · {etat.programme.nom}</span>
      <p className="seance-jour__nom">{etat.jour.nom}</p>
      <p className="seance-jour__detail chiffre">
        {etat.exercices.length} exercices · environ {etat.dureeMin} min
      </p>
      <Link href="/seance" className="seance-jour__lien seance-jour__lien--principal">{enCours ? "Reprendre" : "Commencer"}</Link>
    </section>
  );
}
