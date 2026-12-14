"use client";

import { useState } from "react";
import { Picto } from "@/components/signature/Picto";
import { LIBELLE_REPAS, apportsLigne, somme, type LigneJournal, type Repas } from "@/lib/foods";
import { nombre } from "@/lib/nutrition";
import type { ApercuHier } from "@/lib/server/services/journal.service";
import { LigneRepas } from "./LigneRepas";
import type { RepasLibreEnvoye } from "./repas-libre";

// Un repas de la journée : ses lignes « nom — g — kcal », touchables pour corriger ; vide, il propose « comme hier ».
// Chaque ligne porte en fond sa part des kcal du repas (un trait qui se remplit), pour voir d'un coup d'œil ce qui pèse.

interface BlocRepasProps {
  repas: Repas;
  lignes: LigneJournal[];
  hier: ApercuHier;
  actif: boolean;
  onActiver: () => void;
  onCopierHier: () => void;
  onModifier: (id: string, quantiteG: number) => void;
  onModifierLibre: (id: string, saisie: RepasLibreEnvoye) => void;
  onSupprimer: (ligne: LigneJournal) => void;
}

export function BlocRepas({ repas, lignes, hier, actif, onActiver, onCopierHier, onModifier, onModifierLibre, onSupprimer }: BlocRepasProps) {
  const [edition, setEdition] = useState<string | null>(null);
  const kcal = somme(lignes.map(apportsLigne)).kcal;
  return (
    <section className={actif ? "bloc-repas bloc-repas--actif" : "bloc-repas"} aria-label={LIBELLE_REPAS[repas]}>
      <button type="button" className="bloc-repas__tete" onClick={onActiver} aria-pressed={actif}>
        <span className="bloc-repas__nom">{LIBELLE_REPAS[repas]}</span>
        <span className="chiffre bloc-repas__kcal">
          {nombre(kcal)} <span className="unite">kcal</span>
        </span>
      </button>
      {lignes.length > 0 ? (
        <ul className="bloc-repas__lignes">
          {lignes.map((l) => (
            <li key={l.id}>
              <LigneRepas
                ligne={l}
                kcalRepas={kcal}
                edition={edition === l.id}
                onOuvrir={() => setEdition(l.id)}
                onFermer={() => setEdition(null)}
                onModifier={onModifier}
                onModifierLibre={onModifierLibre}
                onSupprimer={onSupprimer}
              />
            </li>
          ))}
        </ul>
      ) : hier.nb > 0 ? (
        <button type="button" className="comme-hier" onClick={onCopierHier}>
          <Picto nom="recopier" className="size-5" />
          <span>Comme hier</span>
          <span className="chiffre comme-hier__detail">
            {hier.nb} aliment{hier.nb > 1 ? "s" : ""} · {nombre(hier.kcal)} kcal
          </span>
        </button>
      ) : (
        <p className="bloc-repas__vide">Rien de noté</p>
      )}
    </section>
  );
}
