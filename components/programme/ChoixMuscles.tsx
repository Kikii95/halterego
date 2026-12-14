import { LIBELLE_MUSCLE, type Muscle } from "@/lib/training";

// Des pastilles à bascule : un muscle allumé est retenu. Un groupe nommé pour le lecteur d'écran.

// Object.keys perd la clé littérale : les clés de LIBELLE_MUSCLE sont exactement les muscles.
const MUSCLES = Object.keys(LIBELLE_MUSCLE) as Muscle[];

interface ChoixMusclesProps {
  legende: string;
  aide?: string;
  choisis: readonly Muscle[];
  onBasculer: (muscle: Muscle) => void;
}

export function ChoixMuscles({ legende, aide, choisis, onBasculer }: ChoixMusclesProps) {
  return (
    <fieldset className="choix">
      <legend className="libelle">{legende}</legend>
      <div className="ajout__rapides">
        {MUSCLES.map((m) => (
          <button key={m} type="button" className="pastille-quantite" aria-pressed={choisis.includes(m)} onClick={() => onBasculer(m)}>
            {LIBELLE_MUSCLE[m]}
          </button>
        ))}
      </div>
      {aide ? <p className="champ__aide">{aide}</p> : null}
    </fieldset>
  );
}
