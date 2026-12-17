import Link from "next/link";
import { Picto } from "@/components/signature/Picto";
import { Button } from "@/components/ui/button";
import { ENTRAINEMENT, VERSION_MAISON } from "@/core/constants";
import { nombre } from "@/lib/nutrition";
import { LIBELLE_MUSCLE, aUneVersionMaison, jourDuLieu, volumeHebdo, type CatalogueExercices, type Exercice, type Muscle, type Programme } from "@/lib/training";
import { nomExercice } from "./libelles";

// Un programme en carte : rythme, journées, volume par muscle, et ses gestes. Les tiens se modifient et se suppriment, ceux du code non.

const { MIN, MAX } = ENTRAINEMENT.VOLUME_CIBLE_SERIES;
// Échelle de la jauge de volume : la zone cible (10 à 20 séries) en occupe le milieu.
const ECHELLE_SERIES = MAX + MIN / 2;
const MUSCLES_SUIVIS: Muscle[] = ["pectoraux", "dos", "epaules", "quadriceps", "ischios", "fessiers", "biceps", "triceps"];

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
  const volume = volumeHebdo(programme, catalogue);
  const jMaison = programme.jours.filter(aUneVersionMaison);
  const seriesMaison = Object.values(volumeHebdo({ ...programme, jours: programme.jours.map((j) => (aUneVersionMaison(j) ? jourDuLieu(j, true) : { ...j, creneaux: [] })) }, catalogue)).reduce((n, v) => n + v, 0);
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
      <dl className="programme__volume" aria-label="Séries par muscle et par semaine">
        {MUSCLES_SUIVIS.map((m) => (
          <div key={m} className={(volume[m] ?? 0) >= MIN && (volume[m] ?? 0) <= MAX ? "volume volume--cible" : "volume"}>
            <dt>{LIBELLE_MUSCLE[m]}</dt>
            <dd className="chiffre">{nombre(volume[m] ?? 0, 1)}</dd>
            <span className="volume__rail" aria-hidden style={{ "--part": Math.min(1, (volume[m] ?? 0) / ECHELLE_SERIES) } as React.CSSProperties} />
          </div>
        ))}
      </dl>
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
