import { SUIVI_ECRAN } from "@/core/constants";
import { nombre, type JourRepas, type MoyenneRepas } from "@/lib/nutrition";
import { lectureJoursSaisis, lectureMoyenne, partsKcal } from "./lecture-repas";

// Les kcal de chaque jour en barres fines. Un jour sans saisie n'a pas de barre : un petit repère creux sur la ligne de base,
// jamais une barre à zéro. Le tableau, dessous, porte tous les chiffres.

const LARGEUR = 600;
const HAUTEUR = 160;
const MARGE = 8;
const REPERE_CREUX = 3;

export function GraphiqueRepas({ jours, moyenne }: { jours: readonly JourRepas[]; moyenne: MoyenneRepas }) {
  if (jours.length === 0) return null;
  const parts = partsKcal(jours);
  const creneau = (LARGEUR - 2 * MARGE) / jours.length;
  const largeur = creneau * SUIVI_ECRAN.BARRE_PART;
  const base = HAUTEUR - MARGE;
  const haut = HAUTEUR - 2 * MARGE;
  const maxKcal = Math.max(0, ...jours.map((j) => j.kcal ?? 0));
  const yMoyenne = moyenne.kcal != null && maxKcal > 0 ? base - (moyenne.kcal / maxKcal) * haut : null;
  const resume = `Kcal par jour, ${lectureJoursSaisis(moyenne)}, moyenne ${lectureMoyenne(moyenne.kcal, "kcal")}.`;
  return (
    <section className="surface courbe" data-lueur aria-labelledby="suivi-graphique">
      <div className="courbe__tete">
        <h2 id="suivi-graphique" className="libelle m-0">
          Kcal par jour
        </h2>
        <p className="suivi-bloc__lecture">Plus haut : {nombre(Math.round(maxKcal))} kcal. Repère creux : jour non saisi.</p>
      </div>
      <svg viewBox={`0 0 ${LARGEUR} ${HAUTEUR}`} className="courbe__svg" role="img" aria-label={resume}>
        <line x1="0" x2={LARGEUR} y1={base} y2={base} className="courbe__graduation" />
        {jours.map((j, i) => {
          const x = MARGE + i * creneau + (creneau - largeur) / 2;
          const part = parts[i];
          if (part == null) return <rect key={j.jour} x={x} y={base - REPERE_CREUX} width={largeur} height={REPERE_CREUX} className="barre-vide" />;
          return <rect key={j.jour} x={x} y={base - part * haut} width={largeur} height={Math.max(part * haut, 1)} className="barre" />;
        })}
        {yMoyenne != null ? <line x1="0" x2={LARGEUR} y1={yMoyenne} y2={yMoyenne} className="courbe__repere" /> : null}
      </svg>
      <p className="courbe__legende">
        <span className="courbe__cle">
          <span className="courbe__puce" />
          kcal d&apos;un jour saisi
        </span>
        <span className="courbe__cle">
          <span className="courbe__puce courbe__puce--moyenne" />
          moyenne des jours saisis
        </span>
      </p>
    </section>
  );
}
