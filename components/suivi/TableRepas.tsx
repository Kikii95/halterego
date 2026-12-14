import type { JourRepas } from "@/lib/nutrition";
import {
  libelleJourRepas,
  lectureKcal,
  lectureMacros,
  lectureProteines,
  partsKcal,
} from "./lecture-repas";

// Un jour par ligne. Sans saisie : « non saisi », en retrait, jamais 0. Macros partielles : « ≥ macros notées » sous les kcal ; kcal et protéines restent exactes.

export function TableRepas({
  jours,
  aujourdHui,
}: {
  jours: readonly JourRepas[];
  aujourdHui: string;
}) {
  const parts = partsKcal(jours);
  return (
    <section className="surface suivi-bloc" data-lueur aria-labelledby="suivi-jours">
      <h2 id="suivi-jours" className="libelle m-0">
        Jour par jour
      </h2>
      <div
        className="suivi-defile"
        role="region"
        aria-label="Repas jour par jour, défilement horizontal"
        tabIndex={0}
      >
        <table className="suivi-table suivi-table--repas">
          <thead>
            <tr>
              <th scope="col">Jour</th>
              <th scope="col">Kcal</th>
              <th scope="col">Protéines</th>
            </tr>
          </thead>
          <tbody>
            {jours.map((j, i) => (
              <tr
                key={j.jour}
                className={j.saisi ? "repas-ligne" : "repas-ligne repas-ligne--vide"}
              >
                <th scope="row">{libelleJourRepas(j.jour, aujourdHui)}</th>
                <td>
                  <span className="chiffre">{lectureKcal(j)}</span>
                  {j.saisi ? (
                    <span
                      className="trace repas-ligne__trace"
                      aria-hidden
                      style={{ "--part": parts[i] ?? 0, "--i": i } as React.CSSProperties}
                    >
                      <span className="trace__part" />
                    </span>
                  ) : null}
                  {lectureMacros(j) ? (
                    <span className="repas-ligne__partiel">{lectureMacros(j)}</span>
                  ) : null}
                </td>
                <td className="chiffre">{lectureProteines(j)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
