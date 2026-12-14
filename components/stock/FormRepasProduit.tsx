"use client";

import { useState } from "react";
import { lireDecimal } from "@/components/shared/lire-decimal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ProduitStock } from "@/lib/server/services/stock.service";
import { LIBELLE_REPAS, REPAS, type Repas } from "@/lib/foods";
import { apercuRepas, lectureApercu, quantiteProposee, uniteDeQuantite } from "./stock-ecran";

// « En faire un repas » : la quantité mangée et le repas où elle tombe ; l'aperçu montre ce que la ligne apportera,
// calculé comme à l'écriture. La ligne rejoint le journal d'aujourd'hui.

interface FormRepasProduitProps {
  produit: ProduitStock;
  repasPropose: Repas;
  enCours: boolean;
  onAjouter: (quantite: number, repas: Repas) => void;
  onFermer: () => void;
}

export function FormRepasProduit({ produit, repasPropose, enCours, onAjouter, onFermer }: FormRepasProduitProps) {
  const [quantite, setQuantite] = useState(() => quantiteProposee(produit.unite));
  const [repas, setRepas] = useState<Repas>(repasPropose);
  const apercu = apercuRepas(produit, quantite);
  const champ = `repas-${produit.id}`;

  const envoyer = () => {
    const q = lireDecimal(quantite);
    if (q != null && apercu) onAjouter(q, repas);
  };

  return (
    <form
      className="editeur-ligne"
      aria-label={`${produit.nom} : en faire un repas`}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        envoyer();
      }}
    >
      <div className="champ">
        <Label htmlFor={`${champ}-quantite`}>Quantité ({uniteDeQuantite(produit.unite)})</Label>
        <Input id={`${champ}-quantite`} inputMode="decimal" autoComplete="off" autoFocus value={quantite} onChange={(e) => setQuantite(e.target.value)} />
      </div>
      <div className="ajout__rapides" role="group" aria-label="Repas">
        {REPAS.map((r) => (
          <button key={r} type="button" className="pastille-quantite" aria-pressed={r === repas} onClick={() => setRepas(r)}>
            {LIBELLE_REPAS[r]}
          </button>
        ))}
      </div>
      <p className="chiffre stock__apercu" aria-live="polite">
        {apercu ? `= ${lectureApercu(apercu)}` : "Note la quantité (un nombre) pour voir les kcal."}
      </p>
      <p className="champ__aide">Ajouté au journal d&apos;aujourd&apos;hui, au repas choisi.</p>
      <div className="ajout__actions">
        <Button type="button" variant="outline" size="lg" onClick={onFermer}>
          Fermer
        </Button>
        <Button type="submit" size="lg" disabled={enCours || apercu == null}>
          Ajouter au journal
        </Button>
      </div>
    </form>
  );
}
