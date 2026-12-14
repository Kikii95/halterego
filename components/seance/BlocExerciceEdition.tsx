import { Picto } from "@/components/signature/Picto";
import { Button } from "@/components/ui/button";
import type { ExercicePlan } from "@/lib/training";
import type { SerieCarnet } from "@/lib/training/carnet";
import { EditeurSerie } from "./EditeurSerie";
import { ListeSeries } from "./ListeSeries";
import { prochainNumero } from "./numero-serie";
import type { CibleEdition } from "./useEditionSeance";

// Un exercice de la journée dans l'écran de modification : ses séries (touche pour corriger), « Ajouter une série »,
// et l'éditeur ouvert sous la liste quand on corrige ou qu'on ajoute.

interface BlocExerciceEditionProps {
  exercice: ExercicePlan;
  faites: SerieCarnet[];
  cible: CibleEdition | null;
  onChoisir: (cible: CibleEdition | null) => void;
  onValider: (chargeKg: number, reps: number) => void;
  onRetirer: (id: string) => void;
  attente: boolean;
}

export function BlocExerciceEdition({ exercice, faites, cible, onChoisir, onValider, onRetirer, attente }: BlocExerciceEditionProps) {
  const ici = cible?.position === exercice.position ? cible : null;
  const corrigee = faites.find((s) => s.id === ici?.serieId);
  const derniere = faites.at(-1);
  const initial = corrigee ?? { chargeKg: derniere?.chargeKg ?? exercice.proposition.chargeKg ?? 0, reps: derniere?.reps ?? exercice.proposition.repsCible };
  return (
    <section className="edition__bloc" aria-label={exercice.nom}>
      <h2 className="edition__titre">{exercice.nom}</h2>
      {faites.length === 0 ? <p className="libelle m-0">Aucune série notée sur cet exercice.</p> : null}
      <ListeSeries
        exercice={{ ...exercice, series: faites.length }}
        faites={faites}
        tour={false}
        nomme={false}
        edition={ici?.serieId ?? null}
        onCorriger={(id) => onChoisir({ position: exercice.position, serieId: id })}
        onSupprimer={onRetirer}
      />
      {ici ? (
        <fieldset disabled={attente} className="contents">
          <EditeurSerie
            key={ici.serieId ?? "nouvelle"}
            exercice={exercice}
            numero={corrigee?.numero ?? prochainNumero(faites)}
            initial={initial}
            correction={!!corrigee}
            onValider={onValider}
            onAnnuler={() => onChoisir(null)}
          />
        </fieldset>
      ) : (
        <Button variant="outline" size="lg" className="edition__ajout" onClick={() => onChoisir({ position: exercice.position, serieId: null })}>
          <Picto nom="plus" />
          Ajouter une série
        </Button>
      )}
    </section>
  );
}
