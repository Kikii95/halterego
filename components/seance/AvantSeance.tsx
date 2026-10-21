import Link from "next/link";
import { Button } from "@/components/ui/button";
import { nombre } from "@/lib/nutrition";
import type { ExercicePlan } from "@/lib/training";

// Avant de commencer : la séance du jour, chaque exercice avec sa consigne et sa charge proposée.

interface AvantSeanceProps {
  titre: string;
  programmeNom: string;
  dureeMin: number;
  exercices: ExercicePlan[];
  onCommencer: () => void;
}

const objectif = (e: ExercicePlan) =>
  e.proposition.chargeKg == null ? `à choisir × ${e.proposition.repsCible}` : `${nombre(e.proposition.chargeKg, 2)} × ${e.proposition.repsCible}`;

export function AvantSeance({ titre, programmeNom, dureeMin, exercices, onCommencer }: AvantSeanceProps) {
  return (
    <div className="avant cascade">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-2">
          <span className="libelle">{programmeNom} · environ {dureeMin} min</span>
          <h1 className="titre-ecran">{titre}</h1>
        </div>
        <nav className="flex gap-2">
          <Link href="/seance/historique" className="calcul__bouton avant__lien">Historique</Link>
          <Link href="/seance/programme" className="calcul__bouton avant__lien">Programme</Link>
        </nav>
      </header>
      <ol className="surface avant__liste" data-lueur>
        {exercices.map((e) => (
          <li key={e.position} className="avant__ligne">
            <span className="avant__rang chiffre">{e.position + 1}</span>
            <span className="avant__nom">
              {e.nom}
              {e.proposition.motif === "allege" ? <span className="avant__allege"> · séance allégée (plateau)</span> : null}
            </span>
            <span className="avant__consigne chiffre">{e.series} × {e.repsMin}–{e.repsMax}</span>
            <span className={`avant__objectif chiffre${e.proposition.motif === "monte" ? " avant__objectif--monte" : ""}`}>{objectif(e)}</span>
          </li>
        ))}
      </ol>
      <Button size="lg" className="avant__commencer" onClick={onCommencer}>Commencer la séance</Button>
    </div>
  );
}
