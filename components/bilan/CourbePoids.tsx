import { TIME } from "@/core/constants";
import { jourCourt, nombre, signe, variationTendance, type PointTendance } from "@/lib/nutrition";
import { HAUTEUR, LARGEUR, geometrieCourbe } from "./geometrie-courbe";

// La courbe du dimanche (HANDOFF) : pesées brutes en points gris, tendance en trait clair qui se trace,
// dernière valeur au signal. Le chiffre principal est la tendance, pas la pesée du jour.

// Un seul repère par page : le masque qui dévoile la tendance de gauche à droite.
const MASQUE = "courbe-revele";
const AIRE = "courbe-aire";

export function CourbePoids({ points, dimanche }: { points: readonly PointTendance[]; dimanche?: string }) {
  const g = geometrieCourbe(points, dimanche);
  const variationKg = variationTendance(points, TIME.DAYS_PER_WEEK);
  const fin = points.at(-1);
  if (!g || !fin) {
    return (
      <section className="surface courbe" data-lueur>
        <span className="libelle">Tendance du poids</span>
        <p className="courbe__vide">Pas encore de pesée. Note-la le matin sur Aujourd&apos;hui : la courbe démarre à la première.</p>
      </section>
    );
  }
  const pct = (v: number, total: number) => `${(v / total) * 100}%`;
  return (
    <section className="surface courbe" data-lueur>
      <div className="courbe__tete">
        <span className="libelle">Tendance du poids</span>
        <p className="courbe__chiffre">
          <span className="grand-chiffre">{nombre(fin.tendanceKg, 1)}</span> <span className="unite">kg</span>
        </p>
        <p className="libelle m-0">{variationKg == null ? "une semaine de pesées pour voir le rythme" : `${signe(variationKg, 2)} kg en 7 jours`}</p>
      </div>
      <div className="courbe__cadre">
        <svg viewBox={`0 0 ${LARGEUR} ${HAUTEUR}`} className="courbe__svg" role="img" aria-label={`Tendance ${nombre(fin.tendanceKg, 1)} kg, ${g.pesees.length} pesées`}>
          {g.graduations.map((l) => (
            <line key={l.kg} x1="0" x2={LARGEUR} y1={l.y} y2={l.y} className="courbe__graduation" />
          ))}
          {g.pesees.map((p) => (
            <circle key={p.jour} cx={p.x} cy={p.y} r="3" className="courbe__pesee" />
          ))}
          <defs>
            <linearGradient id={AIRE} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="rgb(237 237 237 / 0.10)" />
              <stop offset="1" stopColor="rgb(237 237 237 / 0)" />
            </linearGradient>
          </defs>
          <clipPath id={MASQUE}>
            <rect x="0" y="0" width={LARGEUR} height={HAUTEUR} className="courbe__masque" />
          </clipPath>
          <path d={`${g.trace} L${g.derniere.x} ${HAUTEUR} L${g.premiere.x} ${HAUTEUR} Z`} clipPath={`url(#${MASQUE})`} fill={`url(#${AIRE})`} />
          {g.repere != null ? <line x1={g.repere} x2={g.repere} y1="0" y2={HAUTEUR} className="courbe__repere" /> : null}
          <line x1={g.derniere.x} x2={g.derniere.x} y1={g.derniere.y} y2={HAUTEUR} className="courbe__aplomb" />
          <path d={g.trace} clipPath={`url(#${MASQUE})`} className="courbe__tendance" />
          <circle cx={g.derniere.x} cy={g.derniere.y} r="5" className="courbe__derniere" />
        </svg>
        {g.repere != null && dimanche ? (
          <span className="courbe__repere-libelle" style={{ "--x": g.repere / LARGEUR } as React.CSSProperties}>
            bilan du {jourCourt(dimanche)}
          </span>
        ) : null}
        {g.graduations.map((l) => (
          <span key={l.kg} className="courbe__kg" style={{ top: pct(l.y, HAUTEUR) }}>
            {nombre(l.kg, 1)}
          </span>
        ))}
      </div>
      <div className="courbe__dates libelle">
        <span>{jourCourt(points[0]?.jour ?? fin.jour)}</span>
        <span>{jourCourt(fin.jour)} · dernière pesée</span>
      </div>
      <p className="courbe__legende">
        <span className="courbe__cle"><span className="courbe__puce courbe__puce--pesee" />pesée du matin</span>
        <span className="courbe__cle"><span className="courbe__puce" />tendance (moyenne mobile α 0,1, Walker 1991)</span>
      </p>
    </section>
  );
}
