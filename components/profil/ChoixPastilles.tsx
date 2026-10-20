"use client";

// Choix exclusif en pastilles : le point s'allume au signal sur l'option retenue (DA § 5, point de série).

export interface OptionPastille<T extends string> {
  valeur: T;
  nom: string;
  detail?: string;
}

interface ChoixPastillesProps<T extends string> {
  nom: string;
  legende: string;
  options: OptionPastille<T>[];
  valeur: T | null;
  onChange: (v: T) => void;
}

export function ChoixPastilles<T extends string>({ nom, legende, options, valeur, onChange }: ChoixPastillesProps<T>) {
  return (
    <fieldset className="choix">
      <legend className="libelle">{legende}</legend>
      <div className="choix__options">
        {options.map((o) => (
          <label key={o.valeur} className="choix__option">
            <input
              type="radio"
              name={nom}
              value={o.valeur}
              checked={valeur === o.valeur}
              onChange={() => onChange(o.valeur)}
              className="choix__radio"
            />
            <span className="choix__nom">{o.nom}</span>
            {o.detail ? <span className="choix__detail">{o.detail}</span> : null}
            <span className="choix__point" aria-hidden />
          </label>
        ))}
      </div>
    </fieldset>
  );
}
