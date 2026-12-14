import { AnneauRepos, formatChrono } from "@/components/signature/AnneauRepos";
import { PlanDeCharge } from "@/components/signature/PlanDeCharge";
import { Button } from "@/components/ui/button";
import { ENTRAINEMENT } from "@/core/constants";
import { nombre } from "@/lib/nutrition";
import { disquesParCote, uniteFourchette, type ExercicePlan } from "@/lib/training";

// Le repos entre deux séries (HANDOFF « Séance — repos ») : l'anneau qui se consume et quoi charger ensuite. La légende
// donne le total (repos prévu de l'exercice qu'on vient de finir, plus les « +30 s ») : l'arc se lit contre lui.

interface VueReposProps {
  restant: number;
  total: number;
  suivant: { exercice: ExercicePlan; numero: number; chargeKg: number; reps: number } | null;
  change: boolean;
  onAllonger: () => void;
  onPasser: () => void;
}

export function VueRepos({ restant, total, suivant, change, onAllonger, onPasser }: VueReposProps) {
  const barre = suivant?.exercice.materiel === "barre";
  const { parCote } = disquesParCote(suivant?.chargeKg ?? 0);
  return (
    <>
      <section className="seance__repos" aria-label="Repos">
        <AnneauRepos restant={restant} total={total} legende={`sur ${formatChrono(total)}${change ? " · exo précédent" : suivant ? ` · série ${suivant.numero}` : ""}`} className="seance__anneau" />
      </section>
      {suivant ? (
        <section className="surface seance__suite" data-lueur aria-label="Prochaine série">
          <span className="libelle">{change ? "Ensuite" : "Prochaine série"} · {suivant.exercice.nom}</span>
          {suivant.exercice.aCocher ? (
            <p className="charge-geante seance__suite-charge m-0">À cocher</p>
          ) : (
            <p className="charge-geante seance__suite-charge m-0">
              {suivant.exercice.unite === "s" && !suivant.chargeKg ? null : <>{nombre(suivant.chargeKg, 2)}<span className="unite">kg</span><span className="charge-geante__fois">×</span></>}
              {suivant.reps}
              {suivant.exercice.unite === "s" ? <span className="unite">{uniteFourchette("s").trim()}</span> : null}
            </p>
          )}
          {barre ? (
            <>
              <PlanDeCharge charge={suivant.chargeKg} />
              <p className="plan__legende">
                <span>Par côté</span>
                {parCote.map((d, i) => <span key={`${d}-${i}`} className="chiffre">{nombre(d, 2)}</span>)}
                <span>kg</span>
              </p>
            </>
          ) : null}
        </section>
      ) : null}
      <div className="seance__actions">
        <Button variant="outline" size="lg" onClick={onAllonger}>+{ENTRAINEMENT.REPOS_AJOUT_S} s</Button>
        <Button size="lg" onClick={onPasser}>Passer le repos</Button>
      </div>
    </>
  );
}
