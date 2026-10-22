import Link from "next/link";
import { Reglet } from "@/components/signature/Reglet";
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

// La fiche de la séance (DA v2) : séries, durée et volume prévus, lus avant de commencer.
function FicheSeance({ exercices, dureeMin }: { exercices: ExercicePlan[]; dureeMin: number }) {
  const series = exercices.reduce((n, e) => n + e.series, 0);
  const volume = exercices.reduce((kg, e) => kg + (e.proposition.chargeKg ?? 0) * e.proposition.repsCible * e.series, 0);
  return (
    <dl className="surface avant__fiche" data-lueur>
      <div><dt className="libelle">Séries</dt><dd className="grand-chiffre">{series}</dd></div>
      <div><dt className="libelle">Durée</dt><dd className="grand-chiffre">{dureeMin}<span className="unite">min</span></dd></div>
      <div><dt className="libelle">Volume prévu</dt><dd className="grand-chiffre">{nombre(volume)}<span className="unite">kg</span></dd></div>
    </dl>
  );
}

export function AvantSeance({ titre, programmeNom, dureeMin, exercices, onCommencer }: AvantSeanceProps) {
  return (
    <div className="avant cascade">
      <header className="avant__tete entete-ecran">
        <div className="entete-ecran__ligne">
        <div className="grid gap-2">
          <span className="libelle">{programmeNom} · environ {dureeMin} min</span>
          <h1 className="titre-ecran">{titre}</h1>
        </div>
        <nav className="flex gap-2">
          <Link href="/seance/historique" className="calcul__bouton avant__lien">Historique</Link>
          <Link href="/seance/programme" className="calcul__bouton avant__lien">Programme</Link>
        </nav>
        </div>
        <Reglet part={0} />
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
      <aside className="avant__cote">
        <FicheSeance exercices={exercices} dureeMin={dureeMin} />
        <Button size="lg" className="avant__commencer" onClick={onCommencer}>Commencer la séance</Button>
      </aside>
    </div>
  );
}
