import Link from "next/link";
import type { JourDeLaSemaine } from "@/lib/training";
import { majuscule, nomJourSemaine } from "@/lib/training";
import { ChoixPlanning, type JourneeOption } from "./ChoixPlanning";

// Le planning de la semaine : pour chaque jour, une journée du programme actif ou le repos, la même chaque semaine.
// La bande de la séance règle les mêmes jours un à un.

interface PlanningProps {
  programmeId: string;
  programmeNom: string;
  journees: readonly JourneeOption[];
  bande: readonly JourDeLaSemaine[];
}

export function Planning({ programmeId, programmeNom, journees, bande }: PlanningProps) {
  return (
    <section className="surface groupe planning" data-lueur aria-labelledby="planning-titre">
      <div className="grid gap-2">
        <span className="libelle" id="planning-titre">Planning de la semaine</span>
        <p className="m-0 text-texte-2">Une journée de « {programmeNom} » ou le repos, chaque semaine. Le même réglage se fait jour par jour depuis la bande de la séance.</p>
      </div>
      <ul className="planning__jours">
        {bande.map((j) => (
          <li key={j.jourSemaine} className="planning__jour">
            <span className="planning__nom" id={`planning-jour-${j.jourSemaine}`}>{majuscule(nomJourSemaine(j.jourSemaine))}</span>
            <ChoixPlanning programmeId={programmeId} jourSemaine={j.jourSemaine} prevu={j.prevu} journees={journees} legendeId={`planning-jour-${j.jourSemaine}`} />
          </li>
        ))}
      </ul>
    </section>
  );
}

// Sans programme actif, il n'y a rien à prévoir : l'écran le dit et porte la première action.
export function PlanningVide() {
  return (
    <section className="surface groupe planning" data-lueur aria-labelledby="planning-titre">
      <div className="grid gap-2">
        <span className="libelle" id="planning-titre">Planning de la semaine</span>
        <p className="m-0 text-texte-2">Aucun programme actif : le planning prévoit une journée du programme par jour de la semaine.</p>
      </div>
      <Link href="/seance/programme" className="calcul__bouton avant__lien">Choisir un programme</Link>
    </section>
  );
}
