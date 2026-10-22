"use client";

import { ENTRAINEMENT } from "@/core/constants";
import { useWakeLock } from "@/lib/use-wake-lock";
import { bilanSeance } from "@/lib/training";
import { seanceComplete, serieAFaire, seriesDe } from "@/lib/training/carnet";
import { AvantSeance } from "./AvantSeance";
import { BilanFin } from "./BilanFin";
import { EditeurSerie } from "./EditeurSerie";
import { EnteteExercice } from "./EnteteExercice";
import { ListeSeries } from "./ListeSeries";
import { PiedCarnet } from "./PiedCarnet";
import { VueRepos } from "./VueRepos";
import { useCarnet, type InitCarnet } from "./useCarnet";
import { useRepos } from "./useRepos";

// Le carnet de séance : avant, pendant (série ou repos), après. Écran allumé tant que la séance dure.

interface CarnetProps {
  init: InitCarnet;
  titre: string;
  programmeNom: string;
  dureeMin: number;
}

export function Carnet({ init, titre, programmeNom, dureeMin }: CarnetProps) {
  const c = useCarnet(init);
  const { etat } = c;
  useWakeLock(!!etat.seanceId && !etat.terminee);
  const restant = useRepos(etat.repos, c.finRepos);

  if (!etat.seanceId || !etat.debutA) {
    return <AvantSeance titre={titre} programmeNom={programmeNom} dureeMin={dureeMin} exercices={init.exercices} onCommencer={c.commencer} />;
  }
  if (etat.terminee) {
    const records = new Map(etat.exercices.map((e) => [e.exerciceId, e.recordE1rm ?? 0]));
    return <BilanFin bilan={bilanSeance(etat.debutA, null, etat.series, records)} titre={titre} enAttente={c.enAttente} />;
  }
  const ex = etat.exercices[etat.courant];
  const aFaire = serieAFaire(etat);
  if (!ex || !aFaire) return null;
  const editee = etat.series.find((s) => s.id === etat.edition);
  const prevues = etat.exercices.reduce((n, e) => n + e.series, 0);
  const derniere = [...etat.series].sort((a, b) => a.faiteA.localeCompare(b.faiteA)).at(-1);
  return (
    <div className="carnet">
      <EnteteExercice exercice={ex} index={etat.courant} total={etat.exercices.length} onAller={c.aller} part={prevues ? etat.series.length / prevues : 0} />
      {etat.repos && !editee ? (
        <VueRepos
          restant={restant}
          total={etat.repos.totalS}
          suivant={{ exercice: ex, ...aFaire }}
          change={derniere?.position !== ex.position}
          onAllonger={() => c.allongerRepos(ENTRAINEMENT.REPOS_AJOUT_S)}
          onPasser={c.finRepos}
        />
      ) : (
        <EditeurSerie
          key={`${etat.courant}-${aFaire.numero}-${etat.edition ?? ""}`}
          exercice={ex}
          numero={editee?.numero ?? aFaire.numero}
          initial={editee ?? aFaire}
          correction={!!editee}
          onValider={c.valider}
          onAnnuler={() => c.corriger(null)}
        />
      )}
      <ListeSeries
        exercice={ex}
        faites={seriesDe(etat, etat.courant)}
        prevue={aFaire}
        edition={etat.edition}
        onCorriger={c.corriger}
        onSupprimer={c.supprimer}
      />
      <PiedCarnet enAttente={c.enAttente} complete={seanceComplete(etat)} onTerminer={c.terminer} />
    </div>
  );
}
