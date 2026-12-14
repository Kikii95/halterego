"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { STOCK } from "@/core/constants";
import type { ProduitStock } from "@/lib/server/services/stock.service";
import {
  BROUILLON_PRODUIT_VIDE,
  brouillonDepuisProduit,
  libelleEnergie,
  libelleProteines,
  verifierProduit,
  type BrouillonProduit,
  type ProduitEnvoye,
} from "./stock-ecran";

// Ajouter un produit au stock (produit absent) ou corriger celui d'une ligne. Les kcal et les protéines se donnent pour 100 g,
// ou par unité quand on en nomme une (un œuf, un pot) : le libellé des champs suit.

interface FormProduitProps {
  produit?: ProduitStock;
  enCours: boolean;
  onEnregistrer: (saisie: ProduitEnvoye) => void;
  onAbandonner: () => void;
}

type Cle = "nom" | "quantite" | "kcal" | "proteines" | "unite";

export function FormProduit({ produit, enCours, onEnregistrer, onAbandonner }: FormProduitProps) {
  const [b, setB] = useState<BrouillonProduit>(() => (produit ? brouillonDepuisProduit(produit) : BROUILLON_PRODUIT_VIDE));
  const [erreur, setErreur] = useState<string | null>(null);
  const id = produit ? `produit-${produit.id}` : "produit-nouveau";
  const maj = (cle: Cle, valeur: string) => setB((x) => ({ ...x, [cle]: valeur }));

  const envoyer = () => {
    const v = verifierProduit(b);
    if (!v.ok) return setErreur(v.erreur);
    setErreur(null);
    onEnregistrer(v.saisie);
  };

  return (
    <form
      className={produit ? "editeur-ligne" : "surface ajout"}
      aria-label={produit ? `Modifier ${produit.nom}` : "Ajouter un produit au stock"}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        envoyer();
      }}
    >
      {produit ? null : <span className="libelle">Nouveau produit</span>}
      <div className="champ">
        <Label htmlFor={`${id}-nom`}>Produit</Label>
        <Input id={`${id}-nom`} value={b.nom} maxLength={STOCK.NOM_MAX} autoComplete="off" autoFocus onChange={(e) => maj("nom", e.target.value)} />
      </div>
      <div className="groupe__champs">
        <div className="champ">
          <Label htmlFor={`${id}-quantite`}>Quantité en stock</Label>
          <Input id={`${id}-quantite`} value={b.quantite} maxLength={STOCK.QUANTITE_TEXTE_MAX} autoComplete="off" placeholder="1 kg, 6 œufs…" onChange={(e) => maj("quantite", e.target.value)} />
        </div>
        <div className="champ">
          <Label htmlFor={`${id}-unite`}>Unité</Label>
          <Input id={`${id}-unite`} value={b.unite} maxLength={STOCK.UNITE_MAX} autoComplete="off" placeholder="œuf, pot… (vide : 100 g)" onChange={(e) => maj("unite", e.target.value)} />
        </div>
      </div>
      <div className="groupe__champs">
        <div className="champ">
          <Label htmlFor={`${id}-kcal`}>{libelleEnergie(b.unite)}</Label>
          <Input id={`${id}-kcal`} inputMode="decimal" autoComplete="off" value={b.kcal} onChange={(e) => maj("kcal", e.target.value)} />
        </div>
        <div className="champ">
          <Label htmlFor={`${id}-proteines`}>{libelleProteines(b.unite)}</Label>
          <Input id={`${id}-proteines`} inputMode="decimal" autoComplete="off" value={b.proteines} onChange={(e) => maj("proteines", e.target.value)} />
        </div>
      </div>
      <div className="ajout__rapides" role="group" aria-label="Catégorie">
        {STOCK.CATEGORIES.map((c) => (
          <button key={c} type="button" className="pastille-quantite" aria-pressed={c === b.categorie} onClick={() => setB((x) => ({ ...x, categorie: c }))}>
            {c}
          </button>
        ))}
      </div>
      {erreur ? <p className="champ__erreur" role="alert">{erreur}</p> : null}
      <div className="ajout__actions">
        <Button type="button" variant="outline" size="lg" onClick={onAbandonner}>
          Abandonner
        </Button>
        <Button type="submit" size="lg" disabled={enCours}>
          {produit ? "Enregistrer" : "Ajouter au stock"}
        </Button>
      </div>
    </form>
  );
}
