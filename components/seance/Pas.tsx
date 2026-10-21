"use client";

import { useState } from "react";

// Un réglage au pouce : − valeur +, cibles de 3,5 rem (HANDOFF : actions de séance), saisie directe possible.

interface PasProps {
  libelle: string;
  valeur: number;
  pas: number;
  min: number;
  max: number;
  unite: string;
  onChange: (v: number) => void;
}

const CENTIEMES = 100;
const arrondi = (v: number) => Math.round(v * CENTIEMES) / CENTIEMES;
const affiche = (v: number) => String(v).replace(".", ",");

export function Pas({ libelle, valeur, pas, min, max, unite, onChange }: PasProps) {
  const borne = (v: number) => Math.min(max, Math.max(min, arrondi(v)));
  // Pendant la frappe, le texte reste tel quel (« 82, » doit pouvoir devenir « 82,5 »).
  const [brouillon, setBrouillon] = useState<string | null>(null);
  return (
    <div className="pas">
      <span className="libelle">{libelle}</span>
      <div className="pas__reglage">
        <button type="button" className="pas__bouton" aria-label={`${libelle} moins ${affiche(pas)}`} onClick={() => onChange(borne(valeur - pas))}>
          −
        </button>
        <label className="pas__valeur">
          <input
            className="pas__champ grand-chiffre"
            inputMode="decimal"
            aria-label={libelle}
            value={brouillon ?? affiche(valeur)}
            onFocus={(e) => {
              setBrouillon(affiche(valeur));
              e.target.select();
            }}
            onBlur={() => setBrouillon(null)}
            onChange={(e) => {
              setBrouillon(e.target.value);
              const v = Number(e.target.value.replace(",", "."));
              if (e.target.value !== "" && Number.isFinite(v)) onChange(borne(v));
            }}
          />
          <span className="unite">{unite}</span>
        </label>
        <button type="button" className="pas__bouton" aria-label={`${libelle} plus ${affiche(pas)}`} onClick={() => onChange(borne(valeur + pas))}>
          +
        </button>
      </div>
    </div>
  );
}
