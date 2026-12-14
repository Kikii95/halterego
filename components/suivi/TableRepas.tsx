import type { JourRepas } from "@/lib/nutrition";
import { libelleJourRepas, lectureKcal, lectureMacros, lectureProteines, partsKcal } from "./lecture-repas";

// Un jour par ligne. Sans saisie : « non saisi », en retrait, jamais 0. Macros partielles : « ≥ notés », dit en toutes lettres pour les lecteurs d'écran ; kcal et protéines restent exactes.

export function TableRepas({ jours, aujourdHui }: { jours: readonly JourRepas[]; aujourdHui: string }) {
  const parts = partsKcal(jours);
  return (
    <section className="surface suivi-bloc" data-lueur aria-labelledby="suivi-jours">
      <h2 id="suivi-jours" className="libelle m-0">
        Jour par jour
      </h2>
      <table className="suivi-table suivi-table--repas">
        <thead>
          <tr>
            <th scope="col">Jour</th>
            <th scope="col">Kcal</th>
            <th scope="col">Protéines</th>
            <th scope="col">Glucides, lipides</th>
          </tr>
        </thead>
        <tbody>
          {jours.map((j, i) => (
            <tr key={j.jour} className={j.saisi ? "repas-ligne" : "repas-ligne repas-ligne--vide"}>
              <th scope="row">{libelleJourRepas(j.jour, aujourdHui)}</th>
              <td>
                <span className="chiffre">
                  {lectureKcal(j)}
                </span>
                {j.saisi ? (
                  <span className="trace repas-ligne__trace" aria-hidden style={{ "--part": parts[i] ?? 0, "--i": i } as React.CSSProperties}>
                    <span className="trace__part" />
                  </span>
                ) : null}
              </td>
              <td className="chiffre">{lectureProteines(j)}</td>
              <td className="chiffre">
                {lectureMacros(j)}
                {j.macrosPartielles ? <span className="sr-only"> : au moins ceux notés, une ligne libre n&apos;en donne pas</span> : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
