import { Afficheur } from "@/components/signature/Afficheur";
import { BarreChargee } from "@/components/signature/BarreChargee";
import { Lampes } from "@/components/signature/Lampes";
import { Moletage } from "@/components/signature/Moletage";
import { disquesParCote } from "@/lib/training/disques";
import { SEANCE_EXEMPLE as S } from "./donnees";

const kg = (n: number) => String(n).replace(".", ",");

// Variante A retenue (design/HANDOFF.md) avec les trois corrections du juge.
export function SeanceRepos() {
  const { parCote } = disquesParCote(S.prochaine.charge);
  return (
    <div className="seance">
      <header className="seance__tete">
        <h1 className="titre-ecran seance__exercice">{S.exercice}</h1>
        <span className="libelle">{S.rang}</span>
      </header>
      <section className="seance__repos" aria-label="Repos">
        <Afficheur secondes={S.reposRestantS} autotest className="seance__afficheur" />
        <p className="afficheur__legende">Repos avant la série {S.prochaine.numero}</p>
      </section>
      <section className="seance__suite" aria-label="Prochaine série">
        <Moletage className="seance__moletage" />
        <p className="libelle m-0">Ensuite</p>
        <p className="chiffre charge-geante m-0">
          {kg(S.prochaine.charge)}<span className="unite">kg</span><span className="serie__fois">×</span>{S.prochaine.reps}
        </p>
        <BarreChargee charge={S.prochaine.charge} />
        <p className="barre__detail">Par côté : {parCote.map(kg).join(" + ")}</p>
      </section>
      <ol className="bande-series" aria-label="Séries de l'exercice">
        {S.series.map((s) => (
          <li key={s.numero} className={`bande-series__pastille bande-series__pastille--${s.etat}`}>
            <span className="chiffre">{kg(s.charge)}×{s.reps}</span>
            <Lampes verdict={s.etat === "faite" ? "valide" : "a-faire"} />
          </li>
        ))}
      </ol>
      <div className="seance__actions">
        <button type="button" className="pas">+30 s</button>
        <button type="button" className="pas">Passer</button>
      </div>
    </div>
  );
}
