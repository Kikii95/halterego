import { nombre } from "@/lib/nutrition";
import type { SemaineSuivi } from "@/lib/training";
import { echelleSeries, libelleRepere, lectureSeances, type Repere } from "./echelles";
import { JaugeMuscle } from "./JaugeMuscle";

// La semaine en cours : séances, séries et tonnage en grands chiffres, puis les séries de chaque muscle contre le repère.

export function SemaineCourante({ semaine, repere }: { semaine: SemaineSuivi; repere: Repere }) {
  const echelle = echelleSeries(
    semaine.muscles.map((m) => m.series),
    repere,
  );
  return (
    <section className="surface suivi-bloc suivi-bloc--courante" data-lueur aria-labelledby="suivi-semaine">
      <h2 id="suivi-semaine" className="libelle m-0">
        Cette semaine
      </h2>
      <dl className="suivi-chiffres">
        <div>
          <dt className="libelle">Séances</dt>
          <dd className="grand-chiffre">{lectureSeances(semaine)}</dd>
        </div>
        <div>
          <dt className="libelle">Séries</dt>
          <dd className="grand-chiffre">{nombre(semaine.series)}</dd>
        </div>
        <div>
          <dt className="libelle">Tonnage</dt>
          <dd className="grand-chiffre">
            {nombre(Math.round(semaine.tonnage))}
            <span className="unite">kg</span>
          </dd>
        </div>
      </dl>
      <hr className="filet" />
      <h3 className="libelle m-0">Séries par muscle · repère {libelleRepere(repere)}</h3>
      <ul className="muscles">
        {semaine.muscles.map((m, i) => (
          <JaugeMuscle key={m.muscle} muscle={m} echelle={echelle} index={i} />
        ))}
      </ul>
      <p className="suivi-note">
        Une série compte pour son muscle principal, la moitié pour chaque muscle secondaire. Les cases à cocher ne comptent pas. La bande claire du rail est le repère.
      </p>
    </section>
  );
}
