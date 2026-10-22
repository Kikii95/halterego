"use client";

import { useId, useState, type ReactNode } from "react";

// Le calcul déplié (DA § 5) : chaque chiffre clé montre sa formule, valeurs substituées, et sa source.

export interface LigneCalcul {
  nom: string;
  formule: string;
  resultat: string;
}

interface CalculDeplieProps {
  valeur: ReactNode;
  lignes: LigneCalcul[];
  source: string;
  ouvert?: boolean;
  // Un instrument devant le chiffre (cadran du jour) : la surface passe en disposition « cadran ».
  visuel?: ReactNode;
}

export function CalculDeplie({ valeur, lignes, source, ouvert = false, visuel }: CalculDeplieProps) {
  const [deplie, setDeplie] = useState(ouvert);
  const id = useId();
  return (
    <div className={visuel ? "surface calcul calcul--cadran" : "surface calcul"} data-lueur>
      <div className="calcul__tete">
        {visuel ? <div className="calcul__visuel">{visuel}</div> : null}
        <div className="calcul__valeur">{valeur}</div>
        <button type="button" className="calcul__bouton" aria-expanded={deplie} aria-controls={id} onClick={() => setDeplie(!deplie)}>
          {deplie ? "Masquer" : "Le calcul"}
        </button>
      </div>
      {deplie ? (
        <div id={id} className="grid gap-3">
          <hr className="filet" />
          <ol className="calcul__lignes">
            {lignes.map((l, i) => (
              <li key={l.nom} className="calcul__ligne" style={{ "--i": i } as React.CSSProperties}>
                <span className="calcul__nom">{l.nom}</span>
                <span className="calcul__resultat">{l.resultat}</span>
                <span className="calcul__formule">{l.formule}</span>
              </li>
            ))}
          </ol>
          <p className="calcul__source">{source}</p>
        </div>
      ) : null}
    </div>
  );
}
