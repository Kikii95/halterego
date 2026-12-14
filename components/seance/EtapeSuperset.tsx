import type { EtapeSeance } from "@/lib/training";
import { uniteFourchette } from "@/lib/training";

// Un superset : A puis B tenus ensemble, série après série, repos après le duo seulement. Le tour de l'exercice en cours
// porte le filet de signal.

interface EtapeSupersetProps {
  etape: EtapeSeance;
  faitesDe: (position: number) => number;
  tour: number;
}

export function EtapeSuperset({ etape, faitesDe, tour }: EtapeSupersetProps) {
  return (
    <section className="surface superset" data-lueur aria-label="Superset">
      <span className="libelle">Superset · enchaîne les deux, repos après le duo</span>
      <ol className="superset__duo">
        {etape.exercices.map(({ exercice: e }) => (
          <li key={e.position} className={`superset__exo${e.position === tour ? " superset__exo--tour" : ""}`} aria-current={e.position === tour ? "step" : undefined}>
            <span className="superset__lettre chiffre">{e.superset}</span>
            <span className="superset__nom">{e.nom}</span>
            <span className="superset__fourchette chiffre">{e.repsMin}–{e.repsMax}{uniteFourchette(e.unite)}</span>
            <span className="superset__compte chiffre">{faitesDe(e.position)} / {e.series}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
