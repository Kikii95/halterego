import type { ReactNode } from "react";
import { ENTRAINEMENT } from "@/core/constants";
import { exerciceEnPlus, progressionPrevue } from "@/lib/training";
import { etapesDe, exerciceComplet, exercicesEffectifs, serieAFaire, seriesDe } from "@/lib/training/carnet";
import { AjoutEnPlus } from "./AjoutEnPlus";
import { CaseACocher } from "./CaseACocher";
import { EditeurSerie } from "./EditeurSerie";
import { EnteteExercice } from "./EnteteExercice";
import { EtapeSuperset } from "./EtapeSuperset";
import { ListeSeries } from "./ListeSeries";
import { Variante } from "./Variante";
import { VueRepos } from "./VueRepos";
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
}

export function SeanceEnCours({ c, restant, pied, rattrapage }: SeanceEnCoursProps) {
  const { etat } = c;
  const etapes = etapesDe(etat);
  const etape = etapes[etat.courant];
  const aFaire = serieAFaire(etat);
  if (!etape || !aFaire) return null;
  const effectifs = exercicesEffectifs(etat);
  const editee = etat.series.find((s) => s.id === etat.edition);
  const exEditee = editee ? effectifs[editee.position] : undefined;
  const ex = aFaire.exercice;
  const { faites, prevues } = progressionPrevue(effectifs, etat.series);
  const derniere = [...etat.series].sort((a, b) => a.faiteA.localeCompare(b.faiteA)).at(-1);
  const dernierePosition = seriesDe(etat, ex.position).at(-1);
  const supersetEnCours = etape.superset;
  const enPlus = !!rattrapage && exerciceEnPlus(ex.position, rattrapage.premierEnPlus);
  // Rattrapage : l'étape est faite, une série de plus s'ajoute sur demande seulement.
  const demandeEnPlus = !!rattrapage && !editee && !ex.aCocher && etape.exercices.every((e) => exerciceComplet(etat, e.exercice.position));

  return (
    <div className={enPlus ? "carnet carnet--en-plus" : "carnet"}>
      <EnteteExercice etape={etape} exercice={ex} index={etat.courant} total={etapes.length} onAller={c.aller} faites={faites} prevues={prevues} />
      {ex.aCocher && !exEditee ? (
        <CaseACocher exercice={ex} fait={!!dernierePosition} onBasculer={() => (dernierePosition ? c.supprimer(dernierePosition.id) : c.valider(0, 1))} />
      ) : demandeEnPlus && !rattrapage?.ajoutOuvert ? (
        <AjoutEnPlus exercice={ex} faites={seriesDe(etat, ex.position).length} onAjouter={() => rattrapage?.onAjouter()} />
      ) : etat.repos && !editee && !rattrapage ? (
        <VueRepos
          restant={restant}
          total={etat.repos.totalS}
          suivant={aFaire}
          change={derniere?.position !== ex.position}
          onAllonger={() => c.allongerRepos(ENTRAINEMENT.REPOS_AJOUT_S)}
          onPasser={c.finRepos}
        />
      ) : (
        <EditeurSerie
          key={`${etat.courant}-${aFaire.position}-${aFaire.numero}-${etat.edition ?? ""}`}
          exercice={exEditee ?? ex}
          numero={editee?.numero ?? aFaire.numero}
          initial={editee ?? aFaire}
          mode={editee ? "correction" : demandeEnPlus ? "en-plus" : "serie"}
          nomme={supersetEnCours}
          onValider={c.valider}
          onAnnuler={() => c.corriger(null)}
        />
      )}
      <div className="seance__series seance__colonne">
        {supersetEnCours ? <EtapeSuperset etape={etape} faitesDe={(p) => seriesDe(etat, p).length} tour={ex.position} /> : null}
        {etape.exercices.map(({ exercice: e }) => (
          <Variante
            key={`variante-${e.position}`}
            base={etat.exercices[e.position] ?? e}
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
