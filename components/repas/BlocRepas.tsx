"use client";

import { useState } from "react";
import { Picto } from "@/components/signature/Picto";
import { LIBELLE_REPAS, apportsLigne, somme, type LigneJournal, type Repas } from "@/lib/foods";
import { nombre } from "@/lib/nutrition";
import type { ApercuHier } from "@/lib/server/services/journal.service";
import { EditeurLigne } from "./EditeurLigne";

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
  onSupprimer: (id: string) => void;
}

export function BlocRepas({ repas, lignes, hier, actif, onActiver, onCopierHier, onModifier, onSupprimer }: BlocRepasProps) {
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
          {lignes.map((l) =>
            edition === l.id ? (
              <li key={l.id}>
                <EditeurLigne
                  ligne={l}
                  onEnregistrer={(q) => onModifier(l.id, q)}
                  onRetirer={() => {
                    setEdition(null);
                    onSupprimer(l.id);
                  }}
                  onFermer={() => setEdition(null)}
                />
              </li>
            ) : (
              <li key={l.id}>
                <button
                  type="button"
                  className="ligne-repas"
                  onClick={() => setEdition(l.id)}
                  aria-label={`Corriger ${l.nom}`}
                  style={{ "--part": apportsLigne(l).kcal / Math.max(1, kcal) } as React.CSSProperties}
                >
                  <span className="ligne-repas__nom">{l.nom}</span>
                  <span className="chiffre ligne-repas__g">{nombre(l.quantiteG)} g</span>
                  <span className="chiffre ligne-repas__kcal">{nombre(apportsLigne(l).kcal)}</span>
                </button>
              </li>
            ),
          )}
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
