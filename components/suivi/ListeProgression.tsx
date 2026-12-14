import Link from "next/link";
import { SUIVI_ECRAN } from "@/core/constants";
import { jourLong, nombre } from "@/lib/nutrition";
import type { PointProgression, Unite } from "@/lib/training";
import { mesureDe } from "./geometrie-progression";
import { lectureEcart, lectureSerie, nomMesure, uniteMesure } from "./lecture-progression";

// Les séances de l'exercice, la plus récente d'abord : meilleure série, mesure, trace face à la meilleure, écart avec la précédente.

interface ListeProgressionProps {
  points: readonly PointProgression[];
  unite: Unite;
  exerciceId: string;
  toutVoir: boolean;
}

export function ListeProgression({ points, unite, exerciceId, toutVoir }: ListeProgressionProps) {
  const vus = toutVoir ? points : points.slice(0, SUIVI_ECRAN.LIGNES_PROGRESSION);
  return (
    <section className="surface suivi-bloc" data-lueur aria-labelledby="progression-liste">
      <h2 id="progression-liste" className="libelle m-0">
        {points.length} séance{points.length > 1 ? "s" : ""}
      </h2>
      <div
        className="suivi-defile"
        role="region"
        aria-label="Séances de l'exercice, défilement horizontal"
        tabIndex={0}
      >
        <table className="suivi-table">
          <thead>
            <tr>
              <th scope="col">Séance</th>
              <th scope="col">Meilleure série</th>
              <th scope="col">
                {nomMesure(unite)} ({uniteMesure(unite)}), écart
              </th>
            </tr>
          </thead>
          <tbody>
            {vus.map((p, i) => (
              <tr
                key={p.seanceId}
                className={p.record ? "prog-ligne prog-ligne--record" : "prog-ligne"}
              >
                <th scope="row">
                  <Link href={`/seance/${p.seanceId}`}>{jourLong(p.jour)}</Link>
                </th>
                <td className="chiffre">{lectureSerie(p, unite)}</td>
                <td>
                  <span className="chiffre">
                    {mesureDe(p) == null ? "–" : nombre(mesureDe(p) ?? 0, 1)}
                  </span>
                  <span className="chiffre prog-ligne__ecart">{lectureEcart(p.ecart)}</span>
                  <span
                    className="trace prog-ligne__trace"
                    aria-hidden
                    style={{ "--part": p.part, "--i": i } as React.CSSProperties}
                  >
                    <span className="trace__part" />
                  </span>
                  {p.record ? <span className="prog-ligne__record">meilleure séance</span> : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {points.length > vus.length ? (
        <Link
          href={`/suivi/exercice?exercice=${encodeURIComponent(exerciceId)}&tout=1`}
          className="calcul__bouton avant__lien"
        >
          Afficher les {points.length} séances
        </Link>
      ) : null}
    </section>
  );
}
