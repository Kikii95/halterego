import { ENTRAINEMENT } from "@/core/constants";
import { nombre } from "@/lib/nutrition";
import { LIBELLE_MUSCLE, type Muscle, type Volume } from "@/lib/training";

// Les séries par muscle et par semaine d'une version du programme, avec la jauge de la zone cible.

const { MIN, MAX } = ENTRAINEMENT.VOLUME_CIBLE_SERIES;
// Échelle de la jauge de volume : la zone cible (10 à 20 séries) en occupe le milieu.
const ECHELLE_SERIES = MAX + MIN / 2;
const MUSCLES_SUIVIS: Muscle[] = ["pectoraux", "dos", "epaules", "quadriceps", "ischios", "fessiers", "biceps", "triceps"];

export function VolumeParMuscle({ volume, label = "Séries par muscle et par semaine" }: { volume: Volume; label?: string }) {
  return (
    <dl className="programme__volume" aria-label={label}>
      {MUSCLES_SUIVIS.map((m) => {
        const series = volume[m] ?? 0;
        return (
          <div key={m} className={series >= MIN && series <= MAX ? "volume volume--cible" : "volume"}>
            <dt>{LIBELLE_MUSCLE[m]}</dt>
            <dd className="chiffre">{nombre(series, 1)}</dd>
            <span className="volume__rail" aria-hidden style={{ "--part": Math.min(1, series / ECHELLE_SERIES) } as React.CSSProperties} />
          </div>
        );
      })}
    </dl>
  );
}
