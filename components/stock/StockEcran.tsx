"use client";

import { Picto } from "@/components/signature/Picto";
import { Button } from "@/components/ui/button";
import type { Repas } from "@/lib/foods";
import type { GroupeStock } from "@/lib/server/services/stock.service";
import { FormProduit } from "./FormProduit";
import { GroupeProduits } from "./GroupeProduits";
import { EtatRechercheVide, EtatStockVide } from "./EtatsVides";
import { filtrerGroupes, nombreDeProduits } from "./stock-ecran";
import { NOUVEAU, useStock } from "./useStock";

// L'écran Stock : chercher un produit, en ajouter un, puis la liste par catégorie. Chaque produit se corrige, se retire
// (annulable) ou devient une ligne du journal d'aujourd'hui.

interface StockEcranProps {
  groupes: GroupeStock[];
  jour: string;
  repasPropose: Repas;
}

export function StockEcran({ groupes, jour, repasPropose }: StockEcranProps) {
  const s = useStock(jour);
  const total = nombreDeProduits(groupes);
  const visibles = filtrerGroupes(groupes, s.requete);
  const nouveau = s.edition === NOUVEAU;

  return (
    <div className="stock" aria-busy={s.enCours}>
      {total > 0 ? (
        <div className="stock__outils">
          <form role="search" className="recherche__champ" onSubmit={(e) => e.preventDefault()}>
            <Picto nom="loupe" className="recherche__picto" />
            <input type="search" value={s.requete} onChange={(e) => s.setRequete(e.target.value)} placeholder="Riz, skyr, œufs…" aria-label="Chercher un produit" autoComplete="off" />
          </form>
          <Button type="button" variant="outline" size="lg" onClick={() => s.ouvrirEdition(NOUVEAU)}>
            <Picto nom="plus" /> Ajouter un produit
          </Button>
        </div>
      ) : null}
      {nouveau ? <FormProduit enCours={s.enCours} onEnregistrer={s.ajouter} onAbandonner={s.fermer} /> : null}
      {total === 0 && !nouveau ? <EtatStockVide onAjouter={() => s.ouvrirEdition(NOUVEAU)} /> : null}
      {total > 0 && visibles.length === 0 ? <EtatRechercheVide onVider={() => s.setRequete("")} /> : null}
      {visibles.map((g) => (
        <GroupeProduits key={g.categorie} groupe={g} stock={s} repasPropose={repasPropose} />
      ))}
    </div>
  );
}
