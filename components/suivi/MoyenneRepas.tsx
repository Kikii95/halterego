import type { MoyenneRepas as Moyenne } from "@/lib/nutrition";
import { lectureJoursSaisis, lectureMoyenne, lecturePartiels, MARQUE_PARTIEL } from "./lecture-repas";

// La moyenne ne porte que sur les jours saisis : un jour sans saisie n'est pas un jour à zéro. Le nombre de jours est écrit à côté.

export function MoyenneRepas({ moyenne }: { moyenne: Moyenne }) {
  return (
    <section className="surface suivi-bloc" data-lueur aria-labelledby="suivi-moyenne">
      <div className="suivi-bloc__tete">
        <h2 id="suivi-moyenne" className="libelle m-0">
          Moyenne par jour saisi
        </h2>
        <p className="suivi-bloc__lecture chiffre">{lectureJoursSaisis(moyenne)}</p>
      </div>
      <dl className="suivi-chiffres">
        <div>
          <dt className="libelle">Énergie</dt>
          <dd className="grand-chiffre">{lectureMoyenne(moyenne.kcal, "kcal")}</dd>
        </div>
        <div>
          <dt className="libelle">Protéines</dt>
          <dd className="grand-chiffre">{lectureMoyenne(moyenne.proteinesG, "g")}</dd>
        </div>
      </dl>
      {moyenne.joursPartiels > 0 ? (
        <p className="suivi-note">
          <span className="chiffre">{MARQUE_PARTIEL}</span> marque un jour à macros partielles ({lecturePartiels(moyenne.joursPartiels)}) : une ligne libre dont les glucides ou les lipides manquent. Les kcal et les protéines restent exactes, les glucides et lipides de ce jour sont au moins ceux notés.
        </p>
      ) : null}
    </section>
  );
}
