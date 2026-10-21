import { jourCourt } from "@/lib/nutrition";
import { SOURCE_PLATEAU } from "@/lib/training";
import type { SuiviEntrainement } from "@/lib/server/services/bilan.service";

// Le volet entraînement du bilan : plateaux par exercice, semaine allégée en cours, semaines depuis la dernière.

export function EntrainementSemaine({ suivi }: { suivi: SuiviEntrainement }) {
  return (
    <section className="surface entrainement" data-lueur>
      <span className="libelle">Entraînement</span>
      {suivi.semaineAllegee ? (
        <p className="entrainement__allegee">Semaine allégée jusqu&apos;au {jourCourt(suivi.semaineAllegee)} : séries divisées par deux.</p>
      ) : null}
      {suivi.plateaux.length === 0 ? (
        <p className="entrainement__calme">Aucun plateau : chaque exercice a gagné en charge, en reps ou en e1RM sur ses 3 dernières séances.</p>
      ) : (
        <ul className="entrainement__plateaux">
          {suivi.plateaux.map((p) => (
            <li key={p.exerciceId}>
              <span>{p.nom}</span>
              <span className="chiffre">{p.seancesSansGain} séances sans gain</span>
              <span className="entrainement__suite">séance allégée proposée à la prochaine (charge × 0,9)</span>
            </li>
          ))}
        </ul>
      )}
      <p className="entrainement__compte">
        <span className="chiffre">{suivi.semainesSansAllegement}</span>
        {` semaine${suivi.semainesSansAllegement > 1 ? "s" : ""} d'entraînement depuis la dernière semaine allégée`}
      </p>
      <p className="calcul__source">{SOURCE_PLATEAU}</p>
    </section>
  );
}
