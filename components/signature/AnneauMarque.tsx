import type { ReactNode } from "react";

// L'anneau de la marque (DA v2 § 5) : le cadran de repos sans chiffre, décoratif. Sur les écrans d'entrée l'arc se
// trace une fois jusqu'à sa part (la marque), sur les pages de signal il reste presque vide.

const RAYON = 47;

export function AnneauMarque({ part, children }: { part: number; children: ReactNode }) {
  return (
    <>
      <div className="anneau" aria-hidden>
        <svg viewBox="0 0 100 100">
          <circle className="anneau__piste" cx="50" cy="50" r={RAYON} />
          <circle className="anneau__graduation" cx="50" cy="50" r={RAYON - 4} pathLength="312" />
          <circle className="anneau__arc" cx="50" cy="50" r={RAYON} pathLength="1" style={{ strokeDashoffset: 1 - part }} />
        </svg>
      </div>
      {children}
    </>
  );
}

// Le grand cadran gradué, vide, derrière une page de signal : l'instrument à l'arrêt occupe l'écran (bureau seulement).
export function CadranFond() {
  return (
    <svg className="cadran-fond" viewBox="0 0 100 100" aria-hidden>
      <circle className="cadran-fond__piste" cx="50" cy="50" r="49" />
      <circle className="cadran-fond__graduation" cx="50" cy="50" r="46" pathLength="360" />
      <circle className="cadran-fond__majeures" cx="50" cy="50" r="45" pathLength="360" />
    </svg>
  );
}
