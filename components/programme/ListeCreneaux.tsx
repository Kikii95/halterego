import { Picto } from "@/components/signature/Picto";
import { Button } from "@/components/ui/button";
import type { Exercice } from "@/lib/training";
import type { OptionChoix } from "./Champs";
import { CreneauEditeur } from "./CreneauEditeur";
import type { CreneauForme } from "./editeur-forme";

// Les exercices d'une version (salle ou maison) : la liste, et de quoi en ajouter.

interface ListeCreneauxProps {
  id: string;
  creneaux: readonly CreneauForme[];
  exercices: readonly Exercice[];
  options: readonly OptionChoix[];
  vide: string;
  gestes: {
    onChange: (creneauCle: string, patch: Partial<CreneauForme>) => void;
    onDeplacer: (index: number, sens: -1 | 1) => void;
    onRetirer: (index: number) => void;
    onAjouter: () => void;
  };
}

export function ListeCreneaux({ id, creneaux, exercices, options, vide, gestes }: ListeCreneauxProps) {
  return (
    <>
      {creneaux.length === 0 ? (
        <p className="champ__aide">{vide}</p>
      ) : (
        <ol className="creneaux">
          {creneaux.map((c, i) => (
            <CreneauEditeur
              key={c.cle}
              id={`${id}-${c.cle}`}
              index={i}
              creneaux={creneaux}
              exercices={exercices}
              options={options}
              gestes={{
                onChange: (patch) => gestes.onChange(c.cle, patch),
                onDeplacer: (sens) => gestes.onDeplacer(i, sens),
                onRetirer: () => gestes.onRetirer(i),
              }}
            />
          ))}
        </ol>
      )}
      <Button type="button" variant="outline" size="lg" onClick={gestes.onAjouter}><Picto nom="plus" />Ajouter un exercice</Button>
    </>
  );
}
