import { ENTRAINEMENT } from "@/core/constants";
import { exerciceA, exerciceComplet, exercicesEffectifs, seriesDe, type ProchaineSerie, type SerieCarnet } from "@/lib/training/carnet";
import type { EtapeSeance } from "@/lib/training/etapes";
import { AjoutEnPlus } from "./AjoutEnPlus";
import { CaseACocher } from "./CaseACocher";
import { EditeurSerie } from "./EditeurSerie";
import { VueRepos } from "./VueRepos";
import type { PiloteSeance } from "./pilote";
import type { ModeRattrapage } from "./SeanceEnCours";

// La zone de saisie de l'étape : la case d'un exercice à cocher, la série en plus à demander (rattrapage), le repos, ou l'éditeur.

interface ZoneSaisieProps {
  c: PiloteSeance;
  restant: number;
  etape: EtapeSeance;
  aFaire: ProchaineSerie;
  editee: SerieCarnet | undefined;
  rattrapage?: ModeRattrapage;
}

export function ZoneSaisie({ c, restant, etape, aFaire, editee, rattrapage }: ZoneSaisieProps) {
  const { etat } = c;
  const ex = aFaire.exercice;
  const exEditee = editee ? exerciceA(exercicesEffectifs(etat), editee.position) : undefined;
  const faites = seriesDe(etat, ex.position);
  if (ex.aCocher && !exEditee) {
    const derniere = faites.at(-1);
    return <CaseACocher exercice={ex} fait={!!derniere} onBasculer={() => (derniere ? c.supprimer(derniere.id) : c.valider(0, 1))} />;
  }
  // Rattrapage : l'étape est faite, une série de plus s'ajoute sur demande seulement.
  const demandeEnPlus = !!rattrapage && !editee && !ex.aCocher && etape.exercices.every((e) => exerciceComplet(etat, e.exercice.position));
  if (demandeEnPlus && !rattrapage?.ajoutOuvert) {
    return <AjoutEnPlus exercice={ex} faites={faites.length} onAjouter={() => rattrapage?.onAjouter()} />;
  }
  if (etat.repos && !editee && !rattrapage) {
    const derniere = [...etat.series].sort((a, b) => a.faiteA.localeCompare(b.faiteA)).at(-1);
    return (
      <VueRepos
        restant={restant}
        total={etat.repos.totalS}
        suivant={aFaire}
        change={derniere?.position !== ex.position}
        onAllonger={() => c.allongerRepos(ENTRAINEMENT.REPOS_AJOUT_S)}
        onPasser={c.finRepos}
      />
    );
  }
  return (
    <EditeurSerie
      key={`${etat.courant}-${aFaire.position}-${aFaire.numero}-${etat.edition ?? ""}`}
      exercice={exEditee ?? ex}
      numero={editee?.numero ?? aFaire.numero}
      initial={editee ?? aFaire}
      mode={editee ? "correction" : demandeEnPlus ? "en-plus" : "serie"}
      nomme={etape.superset}
      onValider={c.valider}
      onAnnuler={() => c.corriger(null)}
    />
  );
}
