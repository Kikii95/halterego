import { nombre } from "@/lib/nutrition";
import { lectureSerie, type LigneBilan } from "@/lib/training";

// Une ligne du bilan : l'exercice, ses séries (charge × reps, ou durée, ou « fait » pour une case), son tonnage en trace
// large sur l'échelle commune. Les deux exercices d'un superset se tiennent sous un même filet.

const tonnage = (l: LigneBilan) => (l.aCocher || l.unite === "s" ? 0 : l.series.reduce((t, s) => t + s.chargeKg * s.reps, 0));

function Entete({ ligne: l }: { ligne: LigneBilan }) {
  const lecture = l.aCocher ? "à cocher" : l.meilleureE1rm > 0 ? `e1RM ${nombre(l.meilleureE1rm, 1)} kg${l.record ? " · record" : ""}` : "—";
  return (
    <div className="bilan__tete">
      <span className="bilan__nom">
        {l.superset ? <span className="bilan__superset chiffre">{l.superset}</span> : null}
        {l.nom}
      </span>
      <span className="libelle">{lecture}</span>
    </div>
  );
}

export function tonnageMaxDe(lignes: readonly LigneBilan[]): number {
  return Math.max(1, ...lignes.map(tonnage));
}

export function LigneBilanSeance({ ligne: l, tonnageMax, rang }: { ligne: LigneBilan; tonnageMax: number; rang: number }) {
  const t = tonnage(l);
  const classes = ["bilan__ligne", l.record && "bilan__ligne--record", l.superset && "bilan__ligne--superset"];
  return (
    <li className={classes.filter(Boolean).join(" ")} data-superset={l.superset ?? undefined}>
      <Entete ligne={l} />
      {l.aCocher ? (
        <p className="bilan__fait chiffre m-0">Fait</p>
      ) : (
        <ol className="bilan__barres" aria-label="Séries">
          {l.series.map((s, k) => (
            <li key={`${k}-${s.chargeKg}-${s.reps}`}>
              <span className="chiffre">{lectureSerie(l.unite, s.chargeKg, s.reps).replace(" × ", "×")}</span>
            </li>
          ))}
        </ol>
      )}
      {l.aCocher || l.unite === "s" ? null : (
        <div className="bilan__tonnage">
          <span className="chiffre">{nombre(t)} <span className="unite">kg</span></span>
          <span className="trace trace--fort" aria-hidden>
            <span className="trace__part" style={{ "--part": t / tonnageMax, "--i": rang } as React.CSSProperties} />
          </span>
        </div>
      )}
    </li>
  );
}
