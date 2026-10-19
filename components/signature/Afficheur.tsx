import { CHIFFRES, SEGMENTS, type Segment } from "./geometrie";

// Le chrono mural à 7 segments (DA § 5) : le temps, et seulement le temps. Segments éteints visibles.

const SECONDES_PAR_MINUTE = 60;
const PRECOMPTE_S = 10;

export function formatChrono(secondes: number): string {
  const s = Math.max(0, Math.round(secondes));
  const minutes = Math.floor(s / SECONDES_PAR_MINUTE);
  return `${minutes}:${String(s % SECONDES_PAR_MINUTE).padStart(2, "0")}`;
}

function Chiffre({ valeur }: { valeur: string }) {
  const allumes = CHIFFRES[valeur] ?? "";
  return (
    <svg viewBox="-2 -2 64 108" aria-hidden>
      <g transform="skewX(-6) translate(6 0)">
        {(Object.keys(SEGMENTS) as Segment[]).map((s) => (
          <path key={s} className={allumes.includes(s) ? "seg on" : "seg"} d={SEGMENTS[s]} />
        ))}
      </g>
    </svg>
  );
}

function DeuxPoints() {
  return (
    <svg viewBox="0 0 16 108" aria-hidden>
      <rect className="seg on" x="4" y="30" width="9" height="9" />
      <rect className="seg on" x="2" y="68" width="9" height="9" />
    </svg>
  );
}

interface AfficheurProps {
  secondes: number;
  autotest?: boolean;
  className?: string;
}

export function Afficheur({ secondes, autotest = false, className }: AfficheurProps) {
  const texte = formatChrono(secondes);
  const classes = ["afficheur", secondes <= PRECOMPTE_S && "afficheur--ambre", autotest && "afficheur--autotest", className];
  return (
    <div className={classes.filter(Boolean).join(" ")} role="timer" aria-label={`Repos ${texte}`}>
      {[...texte].map((c, i) => (c === ":" ? <DeuxPoints key={`p${i}`} /> : <Chiffre key={`c${i}`} valeur={c} />))}
    </div>
  );
}
