import { lectureSerie, uniteFourchette, type ExerciceEtape } from "@/lib/training";

// Une ligne de la liste « avant la séance » : rang, nom, consigne en une phrase, objectif ; la variante est annoncée.

export function LigneAvant({ item }: { item: ExerciceEtape }) {
  const e = item.exercice;
  const objectif = e.aCocher ? "à cocher" : lectureSerie(e.unite, e.proposition.chargeKg, e.proposition.repsCible);
  return (
    <li className="avant__ligne">
      <span className="avant__rang chiffre">{item.numero || "·"}</span>
      <span className="avant__nom">
        {e.nom}
        {e.proposition.motif === "allege" ? <span className="avant__allege"> · séance allégée (plateau)</span> : null}
      </span>
      <span className="avant__consigne chiffre">
        {e.aCocher ? (e.sousTitre ?? "case à cocher") : `${e.series} × ${e.repsMin}–${e.repsMax}${uniteFourchette(e.unite)}`}
        {e.variante ? ` · si le poste est pris : ${e.variante.nom}` : ""}
      </span>
      <span className={`avant__objectif chiffre${e.proposition.motif === "monte" ? " avant__objectif--monte" : ""}`}>{objectif}</span>
    </li>
  );
}
