"use client";

import { Pas } from "@/components/seance/Pas";
import { Picto } from "@/components/signature/Picto";
import { Button } from "@/components/ui/button";
import { JOURNAL } from "@/core/constants";
import { LIBELLE_REPAS, apportsDe, arrondi, quantitesRapides, type Repas } from "@/lib/foods";
import { nombre } from "@/lib/nutrition";
import { NOM_SOURCE } from "./sources";
import type { Selection } from "./useJournal";

// L'aliment choisi : la quantité au pouce (proposée d'après ta dernière fois), ce qu'elle apporte, et « Ajouter ».

interface AjoutAlimentProps {
  selection: Selection;
  repas: Repas;
  favori: boolean;
  onQuantite: (g: number) => void;
  onAjouter: () => void;
  onAnnuler: () => void;
  onFavori: () => void;
}

export function AjoutAliment({ selection, repas, favori, onQuantite, onAjouter, onAnnuler, onFavori }: AjoutAlimentProps) {
  const { aliment, quantiteG } = selection;
  const a = arrondi(apportsDe(aliment, quantiteG));
  return (
    <section className="surface ajout" data-lueur aria-label={`Ajouter ${aliment.nom}`}>
      <header className="ajout__tete">
        <div className="ajout__titre">
          <span className="libelle">Ajouter au {LIBELLE_REPAS[repas].toLowerCase()}</span>
          <h2 className="ajout__nom">{aliment.nom}</h2>
          <span className="ajout__detail">
            {[NOM_SOURCE[aliment.source], aliment.source === "perso" ? null : aliment.detail, `${nombre(aliment.kcal)} kcal pour 100 g`].filter(Boolean).join(" · ")}
          </span>
        </div>
        <button type="button" className="ajout__favori" aria-pressed={favori} aria-label={favori ? "Retirer des favoris" : "Ajouter aux favoris"} onClick={onFavori}>
          <Picto nom="favori" />
        </button>
      </header>
      <Pas libelle="Quantité" valeur={quantiteG} pas={JOURNAL.QUANTITE_PAS_G} min={1} max={JOURNAL.QUANTITE_MAX_G} unite="g" onChange={onQuantite} />
      <div className="ajout__rapides" role="group" aria-label="Quantités rapides">
        {quantitesRapides(aliment.portionG).map((q) => (
          <button key={q} type="button" className="pastille-quantite" aria-pressed={q === quantiteG} onClick={() => onQuantite(q)}>
            {q === aliment.portionG ? `1 portion · ${nombre(q)} g` : `${nombre(q)} g`}
          </button>
        ))}
      </div>
      <dl className="ajout__apport">
        <div className="ajout__kcal">
          <dt className="sr-only">Énergie</dt>
          <dd key={a.kcal}>
            {nombre(a.kcal)} <span className="unite">kcal</span>
          </dd>
        </div>
        {(
          [
            ["Protéines", a.proteines],
            ["Glucides", a.glucides],
            ["Lipides", a.lipides],
          ] as const
        ).map(([nom, g]) => (
          <div key={nom} className="ajout__macro">
            <dt className="libelle">{nom}</dt>
            <dd className="chiffre">
              {nombre(g)} <span className="unite">g</span>
            </dd>
          </div>
        ))}
      </dl>
      <div className="ajout__actions">
        <Button type="button" variant="outline" size="lg" onClick={onAnnuler}>
          Annuler
        </Button>
        <Button type="button" size="lg" onClick={onAjouter} disabled={quantiteG <= 0}>
          Ajouter · {nombre(a.kcal)} kcal
        </Button>
      </div>
      <p className="calcul__source">
        {nombre(quantiteG)} g ÷ 100 × {nombre(aliment.kcal)} kcal = {nombre(a.kcal)} kcal
      </p>
    </section>
  );
}
