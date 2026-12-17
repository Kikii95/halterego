import Link from "next/link";
import { Picto } from "@/components/signature/Picto";
import { Button } from "@/components/ui/button";
import { VERSION_MAISON } from "@/core/constants";
import { nombre } from "@/lib/nutrition";
import { aUneVersionMaison, totalSeries, volumeHebdo, volumeMaisonHebdo, type CatalogueExercices, type Exercice, type Programme } from "@/lib/training";
import { VolumeParMuscle } from "./VolumeParMuscle";
import { nomExercice } from "./libelles";

// Un programme en carte : rythme, journées, volume par muscle, et ses gestes. Les tiens se modifient et se suppriment, ceux du code non.

export interface EtatCarte {
  actif: boolean;
  personnel: boolean;
  occupe: boolean;
}

interface CarteProgrammeProps {
  programme: Programme;
  exercices: readonly Exercice[];
  catalogue: CatalogueExercices;
  etat: EtatCarte;
  onUtiliser: () => void;
  onSupprimer: () => void;
}

export function CarteProgramme({ programme, exercices, catalogue, etat, onUtiliser, onSupprimer }: CarteProgrammeProps) {
  const { actif, personnel, occupe } = etat;
  const jMaison = programme.jours.filter(aUneVersionMaison);
  const seriesMaison = totalSeries(volumeMaisonHebdo(programme, catalogue));
  return (
    <article className={`surface programme${actif ? " programme--actif" : ""}`} data-lueur>
      <header className="grid gap-1.5">
        <span className="libelle">{programme.seancesParSemaine} séances par semaine{actif ? " · suivi" : ""}</span>
        <h3 className="programme__nom">{programme.nom}</h3>
        {programme.description ? <p className="programme__description">{programme.description}</p> : null}
      </header>
      <ul className="programme__jours">
        {programme.jours.map((j) => (
          <li key={j.id}>
            <span className="programme__jour">{j.nom}{aUneVersionMaison(j) ? <span className="marque-maison"> · {VERSION_MAISON.LIBELLE}</span> : null}</span>
            <span className="programme__exos">{j.creneaux.length === 0 ? "Aucun exercice" : j.creneaux.map((c) => nomExercice(exercices, c.exerciceId)).join(" · ")}</span>
          </li>
        ))}
      </ul>
      <VolumeParMuscle volume={volumeHebdo(programme, catalogue)} />
      {jMaison.length > 0 ? <p className="champ__aide">{VERSION_MAISON.LIBELLE} : {jMaison.length} journée{jMaison.length > 1 ? "s" : ""}, {nombre(seriesMaison, 1)} séries par semaine.</p> : null}
      <div className="programme__actions">
        <Button size="lg" variant={actif ? "outline" : "default"} disabled={occupe} onClick={onUtiliser} data-utiliser={actif ? undefined : ""}>
          {actif ? "Continuer" : "Utiliser"}
        </Button>
        {personnel ? (
          <>
            <Button asChild size="lg" variant="outline"><Link href={`/seance/programme/${programme.id}`}>Modifier</Link></Button>
            <Button size="icon-lg" variant="destructive" disabled={occupe} onClick={onSupprimer} aria-label={`Supprimer le programme ${programme.nom}`}><Picto nom="corbeille" /></Button>
          </>
        ) : null}
      </div>
    </article>
  );
}
