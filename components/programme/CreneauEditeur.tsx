import { Picto } from "@/components/signature/Picto";
import { Button } from "@/components/ui/button";
import type { Exercice } from "@/lib/training";
import { ChampChoix, ChampTexte, type OptionChoix } from "./Champs";
import { CreneauDetails } from "./CreneauDetails";
import { etiquettesFourchette } from "./libelles";
import { avertissementSuperset } from "./editeur-validation";
import { fourchetteParDefaut, genreExercice, type CreneauForme, type Rang } from "./editeur-forme";

// Un créneau de la journée : l'exercice, les séries, la fourchette, le repos, le superset ; monter, descendre, retirer.

interface CreneauEditeurProps {
  id: string;
  index: number;
  creneaux: readonly CreneauForme[];
  exercices: readonly Exercice[];
  options: readonly OptionChoix[];
  gestes: GestesCreneau;
}

export interface GestesCreneau {
  onChange: (patch: Partial<CreneauForme>) => void;
  onDeplacer: (sens: -1 | 1) => void;
  onRetirer: () => void;
}

const RANGS: { valeur: Rang; nom: string }[] = [
  { valeur: "", nom: "Seul" },
  { valeur: "A", nom: "A" },
  { valeur: "B", nom: "B" },
];

export function CreneauEditeur({ id, index, creneaux, exercices, options, gestes }: CreneauEditeurProps) {
  const { onChange, onDeplacer, onRetirer } = gestes;
  const creneau = creneaux[index];
  if (!creneau) return null;
  const exo = exercices.find((e) => e.id === creneau.exerciceId);
  const aCocher = exo?.aCocher === true;
  const secondes = exo?.unite === "s";
  const bornes = etiquettesFourchette(secondes);
  const alerte = avertissementSuperset(creneaux, index);
  const choisir = (exerciceId: string) => {
    const suivant = exercices.find((e) => e.id === exerciceId);
    const change = exo === undefined || genreExercice(exo) !== genreExercice(suivant);
    onChange(change ? { exerciceId, ...fourchetteParDefaut(suivant) } : { exerciceId });
  };

  return (
    <li className={`creneau${creneau.superset ? ` creneau--${creneau.superset.toLowerCase()}` : ""}`}>
      <div className="creneau__tete">
        <span className="libelle">Exercice {index + 1}{creneau.superset ? ` · ${creneau.superset}` : ""}</span>
        <div className="gestes">
          <Button type="button" variant="ghost" size="icon" disabled={index === 0} onClick={() => onDeplacer(-1)} aria-label={`Monter l'exercice ${index + 1}`}><Picto nom="haut" /></Button>
          <Button type="button" variant="ghost" size="icon" disabled={index === creneaux.length - 1} onClick={() => onDeplacer(1)} aria-label={`Descendre l'exercice ${index + 1}`}><Picto nom="bas" /></Button>
          <Button type="button" variant="ghost" size="icon" onClick={onRetirer} aria-label={`Retirer l'exercice ${index + 1}`}><Picto nom="corbeille" /></Button>
        </div>
      </div>
      <ChampChoix id={`${id}-exo`} label="Exercice" value={creneau.exerciceId} onChange={choisir} options={options} vide="Choisir un exercice" required />
      {aCocher ? (
        <p className="champ__aide">Case à cocher : ni séries, ni répétitions, ni record.</p>
      ) : (
        <div className="creneau__nombres">
          <ChampTexte id={`${id}-series`} label="Séries" value={creneau.series} onChange={(series) => onChange({ series })} saisie={{ nombre: true }} />
          <ChampTexte id={`${id}-min`} label={bornes.min} value={creneau.repsMin} onChange={(repsMin) => onChange({ repsMin })} saisie={{ nombre: true }} />
          <ChampTexte id={`${id}-max`} label={bornes.max} value={creneau.repsMax} onChange={(repsMax) => onChange({ repsMax })} saisie={{ nombre: true }} />
        </div>
      )}
      <div className="creneau__ligne">
        <ChampTexte id={`${id}-repos`} label="Repos" value={creneau.reposS} onChange={(reposS) => onChange({ reposS })} saisie={{ aide: "Vide : calculé.", unite: "s", nombre: true }} />
        <fieldset className="choix">
          <legend className="libelle">Superset</legend>
          <div className="creneau__rangs">
            {RANGS.map((r) => (
              <button key={r.valeur} type="button" className="pastille-quantite" aria-pressed={creneau.superset === r.valeur} onClick={() => onChange({ superset: r.valeur })}>{r.nom}</button>
            ))}
          </div>
        </fieldset>
      </div>
      {alerte ? <p className="champ__aide">{alerte}</p> : null}
      <CreneauDetails id={id} creneau={creneau} options={options} secondes={secondes} onChange={onChange} />
    </li>
  );
}
