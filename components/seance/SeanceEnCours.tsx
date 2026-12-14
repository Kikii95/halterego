import { ENTRAINEMENT } from "@/core/constants";
import { etapesDe, exercicesEffectifs, serieAFaire, seanceComplete, seriesDe } from "@/lib/training/carnet";
import { CaseACocher } from "./CaseACocher";
import { EditeurSerie } from "./EditeurSerie";
import { EnteteExercice } from "./EnteteExercice";
import { EtapeSuperset } from "./EtapeSuperset";
import { ListeSeries } from "./ListeSeries";
import { NotesSeance } from "./NotesSeance";
import { PiedCarnet } from "./PiedCarnet";
import { Variante } from "./Variante";
import { VueRepos } from "./VueRepos";
import type { Carnet } from "./useCarnet";

// La séance en cours : l'étape affichée (un exercice ou un superset), la saisie ou le repos, les séries, les notes.

export function SeanceEnCours({ c, restant }: { c: Carnet; restant: number }) {
  const { etat } = c;
  const etapes = etapesDe(etat);
  const etape = etapes[etat.courant];
  const aFaire = serieAFaire(etat);
  if (!etape || !aFaire) return null;
  const effectifs = exercicesEffectifs(etat);
  const editee = etat.series.find((s) => s.id === etat.edition);
  const exEditee = editee ? effectifs[editee.position] : undefined;
  const ex = aFaire.exercice;
  const prevues = effectifs.reduce((n, e) => n + e.series, 0);
  const derniere = [...etat.series].sort((a, b) => a.faiteA.localeCompare(b.faiteA)).at(-1);
  const dernierePosition = seriesDe(etat, ex.position).at(-1);
  const supersetEnCours = etape.superset;

  return (
    <div className="carnet">
      <EnteteExercice etape={etape} exercice={ex} index={etat.courant} total={etapes.length} onAller={c.aller} faites={etat.series.length} prevues={prevues} />
      {ex.aCocher && !exEditee ? (
        <CaseACocher exercice={ex} fait={!!dernierePosition} onBasculer={() => (dernierePosition ? c.supprimer(dernierePosition.id) : c.valider(0, 1))} />
      ) : etat.repos && !editee ? (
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
          correction={!!editee}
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
      <PiedCarnet
        enAttente={c.enAttente}
        complete={seanceComplete(etat)}
        notes={<NotesSeance valeur={c.notes} onChange={c.noter} onQuitter={c.envoyerNotes} />}
        onTerminer={c.terminer}
      />
    </div>
  );
}
