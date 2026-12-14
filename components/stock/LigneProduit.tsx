"use client";

import { Button } from "@/components/ui/button";
import type { ProduitStock } from "@/lib/server/services/stock.service";
import type { Repas } from "@/lib/foods";
import { FormProduit } from "./FormProduit";
import { FormRepasProduit } from "./FormRepasProduit";
import { valeursProduit } from "./stock-ecran";
import type { StockEtat } from "./useStock";

// Une ligne du stock : nom, quantité, valeurs ; trois gestes au pouce. Corriger ou en faire un repas ouvre son formulaire
// sous la ligne ; retirer agit tout de suite et l'annonce propose « Annuler ».

interface LigneProduitProps {
  produit: ProduitStock;
  stock: StockEtat;
  repasPropose: Repas;
}

export function LigneProduit({ produit, stock, repasPropose }: LigneProduitProps) {
  if (stock.edition === produit.id) {
    return <FormProduit produit={produit} enCours={stock.enCours} onEnregistrer={(saisie) => stock.modifier(produit.id, saisie)} onAbandonner={stock.fermer} />;
  }
  return (
    <>
      <div className="produit">
        <div className="produit__texte">
          <span className="produit__nom">{produit.nom}</span>
          <span className="produit__quantite">{produit.quantite}</span>
          <span className="chiffre produit__valeurs">{valeursProduit(produit)}</span>
        </div>
        <div className="produit__actions">
          <Button type="button" variant="outline" aria-expanded={stock.repasDe === produit.id} onClick={() => stock.ouvrirRepas(produit.id)}>
            En faire un repas
          </Button>
          <Button type="button" variant="ghost" aria-label={`Modifier ${produit.nom}`} onClick={() => stock.ouvrirEdition(produit.id)}>
            Modifier
          </Button>
          <Button type="button" variant="destructive" aria-label={`Retirer ${produit.nom} du stock`} onClick={() => stock.retirer(produit)}>
            Retirer
          </Button>
        </div>
      </div>
      {stock.repasDe === produit.id ? (
        <FormRepasProduit
          produit={produit}
          repasPropose={repasPropose}
          enCours={stock.enCours}
          onAjouter={(quantite, repas) => stock.faireUnRepas(produit, quantite, repas)}
          onFermer={stock.fermer}
        />
      ) : null}
    </>
  );
}
