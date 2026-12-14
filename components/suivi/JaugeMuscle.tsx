import { nombre } from "@/lib/nutrition";
import type { VolumeMuscle } from "@/lib/training";
import { LIBELLE_MUSCLE } from "@/lib/training";
import { libelleZone, partSur, type EchelleSeries } from "./echelles";

// Un muscle sur son rail : la bande du repère en clair, le trait des séries faites. La zone s'écrit en mots, jamais en couleur seule.

export function JaugeMuscle({ muscle, echelle, index }: { muscle: VolumeMuscle; echelle: EchelleSeries; index: number }) {
  const style = {
    "--part": partSur(muscle.series, echelle.plafond),
    "--debut": echelle.bande.debut,
    "--fin": echelle.bande.fin,
    "--i": index,
  } as React.CSSProperties;
  return (
    <li className={`muscle muscle--${muscle.zone}`}>
      <span className="muscle__nom">{LIBELLE_MUSCLE[muscle.muscle]}</span>
      <span className="muscle__valeur chiffre">{nombre(muscle.series, 1)}</span>
      <span className="muscle__zone">{libelleZone(muscle.zone)}</span>
      <span className="muscle__rail" aria-hidden style={style} />
    </li>
  );
}
