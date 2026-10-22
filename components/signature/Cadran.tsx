import type { ReactNode } from "react";

// Le cadran du jour (DA v2 § 5) : même instrument que l'anneau de repos, lu dans l'autre sens. L'arc se remplit de la
// part de la cible déjà consommée ; il passe au signal quand la cible est atteinte. Le chiffre vit au centre.

const RAYON = 46;
const TOUR = 2 * Math.PI;

interface CadranProps {
  part: number;
  children: ReactNode;
  libelle: string;
  className?: string;
}

export function Cadran({ part, children, libelle, className }: CadranProps) {
  const p = Math.min(1, Math.max(0, part));
  const angle = p * TOUR;
  const pointe = { x: 50 + RAYON * Math.cos(angle), y: 50 + RAYON * Math.sin(angle) };
  const classes = ["cadran", p >= 1 && "cadran--atteint", className].filter(Boolean).join(" ");
  return (
    <div className={classes} role="img" aria-label={libelle}>
      <svg viewBox="0 0 100 100" aria-hidden>
        <circle className="cadran__piste" cx="50" cy="50" r={RAYON} />
        <circle className="cadran__graduation" cx="50" cy="50" r={RAYON - 4.5} pathLength="312" />
        <circle className="cadran__majeures" cx="50" cy="50" r={RAYON - 4.5} pathLength="312" />
        <circle className="cadran__arc" cx="50" cy="50" r={RAYON} pathLength="1" style={{ strokeDashoffset: 1 - p }} />
        {p > 0 ? <circle className="cadran__pointe" cx={pointe.x} cy={pointe.y} r="1.6" /> : null}
      </svg>
      <div className="cadran__centre">{children}</div>
    </div>
  );
}
