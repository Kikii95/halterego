import type { ReactNode } from "react";

// Le cadran du jour (DA v2 § 5) : même instrument que l'anneau de repos, même arc au signal porté en lumière. L'arc
// extérieur se remplit de la part de la cible consommée ; trois anneaux fins, en gris étagés, portent les macros.

const RAYON = 46;
const RAYONS_MACROS = [37, 33.5, 30];
const TOUR = 2 * Math.PI;

export interface AnneauMacro {
  nom: string;
  part: number;
}

interface CadranProps {
  part: number;
  children: ReactNode;
  libelle: string;
  macros?: AnneauMacro[];
  className?: string;
}

const borne = (x: number) => Math.min(1, Math.max(0, x));

export function Cadran({ part, children, libelle, macros = [], className }: CadranProps) {
  const p = borne(part);
  const angle = p * TOUR;
  const pointe = { x: 50 + RAYON * Math.cos(angle), y: 50 + RAYON * Math.sin(angle) };
  const classes = ["cadran", p >= 1 && "cadran--atteint", macros.length > 0 && "cadran--macros", className].filter(Boolean).join(" ");
  return (
    <div className={classes} role="img" aria-label={libelle}>
      <svg viewBox="0 0 100 100" aria-hidden>
        <circle className="cadran__piste" cx="50" cy="50" r={RAYON} />
        <circle className="cadran__graduation" cx="50" cy="50" r={RAYON - 4.5} pathLength="312" />
        <circle className="cadran__majeures" cx="50" cy="50" r={RAYON - 4.5} pathLength="312" />
        {p > 0 ? <circle className="cadran__arc" cx="50" cy="50" r={RAYON} pathLength="1" style={{ strokeDashoffset: 1 - p }} /> : null}
        {p > 0 ? <circle className="cadran__pointe" cx={pointe.x} cy={pointe.y} r="1.6" /> : null}
        {macros.map((m, i) => (
          <g key={m.nom} className={`cadran__macro cadran__macro--${i + 1}`} style={{ "--i": i } as React.CSSProperties}>
            <circle className="cadran__macro-piste" cx="50" cy="50" r={RAYONS_MACROS[i]} />
            {m.part > 0 ? (
              <circle className="cadran__macro-arc" cx="50" cy="50" r={RAYONS_MACROS[i]} pathLength="1" style={{ strokeDashoffset: 1 - borne(m.part) }} />
            ) : null}
          </g>
        ))}
      </svg>
      <div className="cadran__centre">{children}</div>
    </div>
  );
}
