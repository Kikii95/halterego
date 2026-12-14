import { RATTRAPAGE } from "@/core/constants";
import { PointSerie } from "@/components/signature/PointSerie";
import { estRecord, lectureSerie, type ExercicePlan } from "@/lib/training";
import type { SerieCarnet } from "@/lib/training/carnet";

// Les séries de l'exercice : notées (touche pour corriger), puis celles qui restent, la prochaine relevée si c'est son tour.
// Dans un superset, chaque exercice a sa liste, nommée.

interface ListeSeriesProps {
  exercice: ExercicePlan;
  faites: SerieCarnet[];
  tour: boolean;
  nomme: boolean;
  edition: string | null;
  onCorriger: (id: string) => void;
  onSupprimer: (id: string) => void;
}

export function ListeSeries({ exercice, faites, tour, nomme, edition, onCorriger, onSupprimer }: ListeSeriesProps) {
  const restantes = Math.max(0, exercice.series - faites.length);
  const cible = exercice.proposition;
  const derniere = faites.at(-1);
  const prevue = { chargeKg: derniere?.chargeKg ?? cible.chargeKg ?? 0, reps: cible.repsCible };
  return (
    <div className="series-bloc">
      {nomme ? <span className="libelle series-bloc__nom">{exercice.nom}</span> : null}
      <ol className="surface series" aria-label={`Séries · ${exercice.nom}`}>
        {faites.map((s) => {
          const record = estRecord(s, exercice.recordE1rm);
          const enPlus = s.numero > exercice.series;
          const classes = ["series__ligne", "series__ligne--faite", record && "series__ligne--record", enPlus && "series__ligne--en-plus", edition === s.id && "series__ligne--edition"];
          return (
            <li key={s.id} className={classes.filter(Boolean).join(" ")}>
              <span className="libelle">Série {s.numero}</span>
              <button type="button" className="series__valeur series__toucher" onClick={() => onCorriger(s.id)} aria-label={`Corriger la série ${s.numero}`}>
                {lectureSerie(exercice.unite, s.chargeKg, s.reps)}
                {record ? <span className="series__record">record e1RM</span> : null}
                {enPlus ? <span className="series__plus">{RATTRAPAGE.ETIQUETTE_EN_PLUS}</span> : null}
              </button>
              <span className="series__fin">
                {edition === s.id && s.id === derniere?.id ? (
                  <button type="button" className="series__supprimer" onClick={() => onSupprimer(s.id)}>Retirer</button>
                ) : null}
                <PointSerie etat={s.reps >= cible.repsCible ? "valide" : "sous-cible"} />
              </span>
            </li>
          );
        })}
        {Array.from({ length: restantes }, (_, i) => faites.length + i + 1).map((numero, i) => (
          <li key={`a-faire-${numero}`} className={`series__ligne ${tour && i === 0 ? "series__ligne--prochaine" : "series__ligne--a-faire"}`}>
            <span className="libelle">Série {numero}</span>
            <span className="series__valeur">{lectureSerie(exercice.unite, prevue.chargeKg, prevue.reps)}</span>
            <PointSerie etat="a-faire" />
          </li>
        ))}
      </ol>
    </div>
  );
}
