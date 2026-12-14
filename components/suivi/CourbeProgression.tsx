import { HAUTEUR, LARGEUR } from "@/components/bilan/geometrie-courbe";
import { jourCourt, nombre } from "@/lib/nutrition";
import type { PointProgression, Unite } from "@/lib/training";
import { geometrieProgression } from "./geometrie-progression";
import { nomMesure, phraseProgression, uniteMesure } from "./lecture-progression";

// La courbe d'un exercice (DA : trait clair, points gris, le record au signal). Sa phrase est lue à la place du dessin ;
// la liste des séances, dessous, porte tous les chiffres.

const MASQUE = "progression-revele";
// Rayons des points du tracé, dans le repère du viewBox : le record se voit plus gros.
const RAYON_POINT = 3;
const RAYON_RECORD = 5;

const pct = (v: number, total: number) => `${(v / total) * 100}%`;

export function CourbeProgression({ points, unite }: { points: readonly PointProgression[]; unite: Unite }) {
  const g = geometrieProgression(points);
  if (!g) return null;
  const phrase = phraseProgression(points, unite);
  return (
    <section className="surface courbe" data-lueur aria-labelledby="progression-courbe">
      <div className="courbe__tete">
        <h2 id="progression-courbe" className="libelle m-0">
          {nomMesure(unite)} par séance
        </h2>
        <p className="suivi-bloc__lecture">{phrase}</p>
      </div>
      <div className="courbe__cadre">
        <svg viewBox={`0 0 ${LARGEUR} ${HAUTEUR}`} className="courbe__svg" role="img" aria-label={phrase}>
          {g.graduations.map((l) => (
            <line key={l.valeur} x1="0" x2={LARGEUR} y1={l.y} y2={l.y} className="courbe__graduation" />
          ))}
          <clipPath id={MASQUE}>
            <rect x="0" y="0" width={LARGEUR} height={HAUTEUR} className="courbe__masque" />
          </clipPath>
          <path d={g.trace} clipPath={`url(#${MASQUE})`} className="courbe__tendance" />
          {g.points.map((p) => (
            <circle key={p.jour} cx={p.x} cy={p.y} r={p.record ? RAYON_RECORD : RAYON_POINT} className={p.record ? "courbe__derniere" : "courbe__pesee"} />
          ))}
        </svg>
        {g.graduations.map((l) => (
          <span key={l.valeur} className="courbe__kg" style={{ top: pct(l.y, HAUTEUR) }}>
            {nombre(l.valeur)}
          </span>
        ))}
      </div>
      <div className="courbe__dates libelle">
        <span>{jourCourt(g.premierJour)}</span>
        <span>{jourCourt(g.dernierJour)}</span>
      </div>
      <p className="courbe__legende">
        <span className="courbe__cle">
          <span className="courbe__puce" />
          {nomMesure(unite)} ({uniteMesure(unite)})
        </span>
        <span className="courbe__cle">
          <span className="courbe__puce courbe__puce--record" />
          meilleure séance
        </span>
      </p>
    </section>
  );
}
