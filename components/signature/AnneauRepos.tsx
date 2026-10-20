// L'anneau de repos (DA § 5) : l'arc de signal se consume avec le temps restant, sa pointe brille.

const SECONDES_PAR_MINUTE = 60;
const PRECOMPTE_S = 10;
const RAYON = 47;

export function formatChrono(secondes: number): string {
  const s = Math.max(0, Math.round(secondes));
  const minutes = Math.floor(s / SECONDES_PAR_MINUTE);
  return `${minutes}:${String(s % SECONDES_PAR_MINUTE).padStart(2, "0")}`;
}

interface AnneauReposProps {
  restant: number;
  total: number;
  legende?: string;
  className?: string;
}

export function AnneauRepos({ restant, total, legende, className }: AnneauReposProps) {
  const texte = formatChrono(restant);
  const part = total > 0 ? Math.min(1, Math.max(0, restant / total)) : 0;
  const classes = ["anneau", restant <= PRECOMPTE_S && "anneau--precompte", className].filter(Boolean).join(" ");
  return (
    <div className={classes} role="timer" aria-label={`Repos restant ${texte}`}>
      <svg viewBox="0 0 100 100" aria-hidden>
        <circle className="anneau__piste" cx="50" cy="50" r={RAYON} />
        <circle className="anneau__graduation" cx="50" cy="50" r={RAYON - 4} pathLength="312" />
        <circle className="anneau__arc" cx="50" cy="50" r={RAYON} pathLength="1" style={{ strokeDashoffset: 1 - part }} />
      </svg>
      <div className="anneau__centre">
        <span className="anneau__temps">{texte}</span>
        {legende ? <span className="libelle">{legende}</span> : null}
      </div>
    </div>
  );
}
