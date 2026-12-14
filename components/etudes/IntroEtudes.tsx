import type { CSSProperties } from "react";
import { ANCRE_REPERES, INTRO_ETUDES } from "@/content/etudes";
import { LegendeNiveau } from "./Avis";

// Le haut de la page (#reperes) : ce qui compte le plus, classé. Le classement est une lecture d'ensemble, pas une mesure :
// les barres sont des repères de rang, sans unité.

const PREMIER = 0;

export function IntroEtudes() {
  return (
    <section id={ANCRE_REPERES} className="surface etudes-intro" aria-labelledby="etudes-titre" data-lueur>
      <h2 id="etudes-titre" className="etudes-intro__titre">
        {INTRO_ETUDES.titre}
      </h2>
      <p className="etudes-intro__chapeau">{INTRO_ETUDES.chapeau}</p>
      <p className="note-etude">{INTRO_ETUDES.meta}</p>
      <ol className="leviers" aria-label="Classement des leviers, du plus au moins important">
        {INTRO_ETUDES.leviers.map((l, i) => (
          <li key={l.nom} className={i === PREMIER ? "levier levier--premier" : "levier"}>
            <span className="levier__nom">{l.nom}</span>
            <span className="levier__rail" style={{ "--part": l.poids } as CSSProperties} aria-hidden />
            <span className="levier__mot chiffre">{l.note}</span>
          </li>
        ))}
      </ol>
      <p className="note-etude">{INTRO_ETUDES.noteClassement}</p>
      <ul className="niveaux" aria-label="Niveaux de preuve">
        {INTRO_ETUDES.niveaux.map((n) => (
          <LegendeNiveau key={n.niveau} niveau={n.niveau} sens={n.sens} />
        ))}
      </ul>
    </section>
  );
}
