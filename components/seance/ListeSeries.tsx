import { PointSerie } from "@/components/signature/PointSerie";
import { nombre } from "@/lib/nutrition";
import { estRecord, type ExercicePlan } from "@/lib/training";
import type { SerieCarnet } from "@/lib/training/carnet";

// Les séries de l'exercice : notées (touche pour corriger), puis celles qui restent, la prochaine relevée.

interface ListeSeriesProps {
  exercice: ExercicePlan;
  faites: SerieCarnet[];
  prevue: { chargeKg: number; reps: number };
  edition: string | null;
  onCorriger: (id: string) => void;
  onSupprimer: (id: string) => void;
}

export function ListeSeries({ exercice, faites, prevue, edition, onCorriger, onSupprimer }: ListeSeriesProps) {
  const restantes = Math.max(0, exercice.series - faites.length);
  const cible = exercice.proposition;
  const derniere = faites.at(-1)?.id;
  return (
    <ol className="surface seance__series series" aria-label={`Séries · ${exercice.nom}`}>
      {faites.map((s) => {
        const record = estRecord(s, exercice.recordE1rm);
        const classes = ["series__ligne", "series__ligne--faite", record && "series__ligne--record", edition === s.id && "series__ligne--edition"];
        return (
          <li key={s.id} className={classes.filter(Boolean).join(" ")}>
            <span className="libelle">Série {s.numero}</span>
            <button type="button" className="series__valeur series__toucher" onClick={() => onCorriger(s.id)} aria-label={`Corriger la série ${s.numero}`}>
              {nombre(s.chargeKg, 2)} × {s.reps}
              {record ? <span className="series__record">record e1RM</span> : null}
            </button>
            <span className="series__fin">
              {edition === s.id && s.id === derniere ? (
                <button type="button" className="series__supprimer" onClick={() => onSupprimer(s.id)}>Retirer</button>
              ) : null}
              <PointSerie etat={s.reps >= cible.repsCible ? "valide" : "sous-cible"} />
            </span>
          </li>
        );
      })}
      {Array.from({ length: restantes }, (_, i) => faites.length + i + 1).map((numero, i) => (
        <li key={`a-faire-${numero}`} className={`series__ligne ${i === 0 ? "series__ligne--prochaine" : "series__ligne--a-faire"}`}>
          <span className="libelle">Série {numero}</span>
          <span className="series__valeur">
            {nombre(prevue.chargeKg, 2)} × {prevue.reps}
          </span>
          <PointSerie etat="a-faire" />
        </li>
      ))}
    </ol>
  );
}
