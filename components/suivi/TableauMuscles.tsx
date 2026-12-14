import { nombre } from "@/lib/nutrition";
import { LIBELLE_MUSCLE, MUSCLES_SUIVI, type SemaineSuivi } from "@/lib/training";
import { libelleSemaine, libelleRepere, libelleZone, type Repere } from "./echelles";

// Les séries de chaque muscle, semaine après semaine. Un tableau : les chiffres sont là, la zone est écrite pour les lecteurs d'écran.

export function TableauMuscles({ semaines, repere }: { semaines: readonly SemaineSuivi[]; repere: Repere }) {
  return (
    <section className="surface suivi-bloc suivi-bloc--muscles" data-lueur aria-labelledby="suivi-muscles">
      <h2 id="suivi-muscles" className="libelle m-0">
        Séries par muscle et par semaine
      </h2>
      <div className="suivi-defile" role="region" aria-label="Séries par muscle et par semaine, défilement horizontal" tabIndex={0}>
        <table className="suivi-table suivi-table--muscles">
          <thead>
            <tr>
              <th scope="col">Muscle</th>
              {semaines.map((s, i) => (
                <th key={s.lundi} scope="col">
                  {libelleSemaine(s.lundi, i === 0)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {MUSCLES_SUIVI.map((muscle) => (
              <tr key={muscle}>
                <th scope="row">{LIBELLE_MUSCLE[muscle]}</th>
                {semaines.map((s) => {
                  const m = s.muscles.find((x) => x.muscle === muscle);
                  return (
                    <td key={s.lundi} className={m ? `cellule cellule--${m.zone}` : "cellule"}>
                      <span className="chiffre">{nombre(m?.series ?? 0, 1)}</span>
                      {m ? <span className="sr-only"> {libelleZone(m.zone)}</span> : null}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="suivi-note">
        Repère : {libelleRepere(repere)} par muscle et par semaine. Chiffre souligné : dans le repère. Chiffre cerclé : au-dessus. Chiffre grisé : sous le repère.
      </p>
    </section>
  );
}
