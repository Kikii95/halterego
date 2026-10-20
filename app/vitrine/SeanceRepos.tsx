import { AnneauRepos } from "@/components/signature/AnneauRepos";
import { PlanDeCharge } from "@/components/signature/PlanDeCharge";
import { PointSerie } from "@/components/signature/PointSerie";
import { Button } from "@/components/ui/button";
import { disquesParCote } from "@/lib/training/disques";
import { SEANCE_EXEMPLE as S } from "./donnees";

const kg = (n: number) => String(n).replace(".", ",");
const ETAT = { faite: "valide", prochaine: "a-faire", "a-faire": "a-faire" } as const;

// Écran signature : le repos entre deux séries (design/HANDOFF.md).
export function SeanceRepos() {
  const { parCote } = disquesParCote(S.prochaine.charge);
  return (
    <div className="seance cascade">
      <header className="seance__tete">
        <h1 className="titre-ecran">{S.exercice}</h1>
        <span className="libelle">{S.rang}</span>
      </header>
      <section className="seance__repos" aria-label="Repos">
        <AnneauRepos restant={S.reposRestantS} total={S.reposTotalS} legende={`Repos · série ${S.prochaine.numero}`} className="seance__anneau" />
      </section>
      <section className="surface seance__suite" data-lueur aria-label="Prochaine série">
        <span className="libelle">Prochaine série</span>
        <p className="charge-geante m-0">
          {kg(S.prochaine.charge)}<span className="unite">kg</span>
          <span className="charge-geante__fois">×</span>{S.prochaine.reps}
        </p>
        <PlanDeCharge charge={S.prochaine.charge} />
        <p className="plan__legende">
          <span>Par côté</span>
          {parCote.map((d, i) => <span key={i} className="chiffre">{kg(d)}</span>)}
          <span>kg</span>
        </p>
      </section>
      <ol className="surface seance__series series" aria-label="Séries de l'exercice">
        {S.series.map((s) => (
          <li key={s.numero} className={`series__ligne series__ligne--${s.etat}`}>
            <span className="libelle">Série {s.numero}</span>
            <span className="series__valeur">{kg(s.charge)} × {s.reps}</span>
            <PointSerie etat={ETAT[s.etat]} />
          </li>
        ))}
      </ol>
      <div className="seance__actions">
        <Button variant="outline" size="lg">+30 s</Button>
        <Button size="lg">Passer le repos</Button>
      </div>
    </div>
  );
}
