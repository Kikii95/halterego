"use client";

import { useId, useState, type ReactNode } from "react";

// La tolérance gravée d'un disque calibré (DA § 5) : chaque chiffre clé déplie sa formule, valeurs substituées.

export interface LigneCalcul {
  nom: string;
  formule: string;
  resultat: string;
}

interface EtiquetteCalibrageProps {
  valeur: ReactNode;
  lignes: LigneCalcul[];
  source: string;
  ouverte?: boolean;
}

export function EtiquetteCalibrage({ valeur, lignes, source, ouverte = false }: EtiquetteCalibrageProps) {
  const [deplie, setDeplie] = useState(ouverte);
  const id = useId();
  return (
    <div className="boitier calibre">
      <div className="calibre__tete">
        <p className="chiffre calibre__valeur m-0">{valeur}</p>
        <button type="button" className="calibre__repere" aria-expanded={deplie} aria-controls={id} onClick={() => setDeplie(!deplie)}>
          Calcul
        </button>
      </div>
      {deplie ? (
        <div id={id}>
          <ol className="calibre__lignes">
            {lignes.map((l, i) => (
              <li key={l.nom} className="calibre__ligne" style={{ "--i": i } as React.CSSProperties}>
                <span className="calibre__nom">{l.nom}</span>
                <span className="calibre__resultat">{l.resultat}</span>
                <span className="calibre__formule">{l.formule}</span>
              </li>
            ))}
          </ol>
          <p className="calibre__source">{source}</p>
        </div>
      ) : null}
    </div>
  );
}
