import type { ReactNode } from "react";
import { VERSION_MAISON } from "@/core/constants";
import { exerciceEnPlus, progressionPrevue } from "@/lib/training";
import { etapesDe, exerciceA, exercicesEffectifs, serieAFaire, seriesDe } from "@/lib/training/carnet";
import { EnteteExercice } from "./EnteteExercice";
import { EtapeSuperset } from "./EtapeSuperset";
import { ListeSeries } from "./ListeSeries";
import { Variante } from "./Variante";
import { ZoneSaisie } from "./ZoneSaisie";
import type { PiloteSeance } from "./pilote";

// La séance en cours : l'étape affichée (un exercice ou un superset), la saisie ou le repos, les séries, le pied.
// Le même écran sert à rattraper une séance passée : plus de repos, la série en plus se demande, l'en plus est mis en avant.

export interface ModeRattrapage {
  // Les exercices dont la position suit les créneaux de la journée sont ajoutés hors programme.
  premierEnPlus: number;
  ajoutOuvert: boolean;
  onAjouter: () => void;
}

interface SeanceEnCoursProps {
  c: PiloteSeance;
  restant: number;
  pied: ReactNode;
  rattrapage?: ModeRattrapage;
  maison?: boolean;
}

export function SeanceEnCours({ c, restant, pied, rattrapage, maison }: SeanceEnCoursProps) {
  const { etat } = c;
  const etapes = etapesDe(etat);
  const etape = etapes[etat.courant];
  const aFaire = serieAFaire(etat);
  if (!etape || !aFaire) return null;
  const effectifs = exercicesEffectifs(etat);
  const editee = etat.series.find((s) => s.id === etat.edition);
  const ex = aFaire.exercice;
  const { faites, prevues } = progressionPrevue(effectifs, etat.series);
  const supersetEnCours = etape.superset;
  const enPlus = !!rattrapage && exerciceEnPlus(ex.position, rattrapage.premierEnPlus);

  return (
    <div className={enPlus ? "carnet carnet--en-plus" : "carnet"}>
      <EnteteExercice etape={etape} exercice={ex} index={etat.courant} total={etapes.length} onAller={c.aller} avancement={{ faites, prevues }} lieu={maison ? VERSION_MAISON.LIBELLE : null} />
      <ZoneSaisie c={c} restant={restant} etape={etape} aFaire={aFaire} editee={editee} rattrapage={rattrapage} />
      <div className="seance__series seance__colonne">
        {supersetEnCours ? <EtapeSuperset etape={etape} faitesDe={(p) => seriesDe(etat, p).length} tour={ex.position} /> : null}
        {etape.exercices.map(({ exercice: e }) => (
          <Variante
            key={`variante-${e.position}`}
            base={exerciceA(etat.exercices, e.position) ?? e}
            active={etat.variantes.includes(e.position)}
            commencee={seriesDe(etat, e.position).length > 0}
            onBasculer={() => c.basculerVariante(e.position)}
          />
        ))}
        {etape.exercices
          .filter(({ exercice: e }) => !e.aCocher)
          .map(({ exercice: e }) => (
            <ListeSeries
              key={e.position}
              exercice={e}
              faites={seriesDe(etat, e.position)}
              tour={e.position === ex.position}
              nomme={supersetEnCours}
              edition={etat.edition}
              onCorriger={c.corriger}
              onSupprimer={c.supprimer}
            />
          ))}
      </div>
      {pied}
    </div>
  );
}
