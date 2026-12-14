import { CalculDeplie, type LigneCalcul } from "@/components/signature/CalculDeplie";
import { ENTRAINEMENT } from "@/core/constants";
import { jourCourt, nombre } from "@/lib/nutrition";
import type { PointProgression, Unite } from "@/lib/training";
import { nomMesure, uniteMesure } from "./lecture-progression";

// Le chiffre clé d'un exercice : sa meilleure mesure, la séance qui la porte, et son calcul déplié (Epley) pour les reps.

const SOURCE =
  "Formule d'Epley (Boyd Epley, 1985) : une estimation, pas un essai à une répétition. Au-delà de " +
  `${ENTRAINEMENT.E1RM_REPS_MAX} répétitions elle dérive (LeSuer 1997) : ces séries ne comptent pas.`;

function lignesEpley(p: PointProgression): LigneCalcul[] {
  const serie = p.meilleureSerie;
  if (!serie || p.e1rmKg == null) return [];
  const charge = nombre(serie.chargeKg, 1);
  const formule =
    serie.reps === 1 ? `${charge} (une répétition : la charge elle-même)` : `${charge} × (1 + ${nombre(serie.reps)} / ${ENTRAINEMENT.EPLEY_DIVISEUR})`;
  return [
    { nom: `Meilleure série du ${jourCourt(p.jour)}`, formule: "charge × répétitions", resultat: `${charge} kg × ${nombre(serie.reps)}` },
    { nom: "Force max estimée", formule, resultat: `${nombre(p.e1rmKg, 1)} kg` },
  ];
}

interface ResumeProgressionProps {
  points: readonly PointProgression[];
  unite: Unite;
  meilleure: number | null;
  meilleureChargeKg: number;
}

export function ResumeProgression({ points, unite, meilleure, meilleureChargeKg }: ResumeProgressionProps) {
  const record = points.find((p) => p.record);
  if (meilleure == null || !record) {
    return (
      <section className="surface suivi-bloc" data-lueur>
        <span className="libelle">{nomMesure(unite)}</span>
        <p className="suivi-note">Pas encore de série qui compte : les séries au-delà de {ENTRAINEMENT.E1RM_REPS_MAX} répétitions n&apos;entrent pas dans l&apos;estimation.</p>
      </section>
    );
  }
  const valeur = (
    <>
      {nombre(meilleure, 1)}
      <span className="unite">
        {uniteMesure(unite)} · {nomMesure(unite)}, {jourCourt(record.jour)}
      </span>
    </>
  );
  if (unite === "s") {
    return (
      <section className="surface suivi-bloc" data-lueur>
        <div className="calcul__valeur">{valeur}</div>
      </section>
    );
  }
  return (
    <CalculDeplie
      valeur={valeur}
      lignes={lignesEpley(record)}
      source={`${SOURCE} Meilleure charge soulevée : ${nombre(meilleureChargeKg, 1)} kg.`}
    />
  );
}
