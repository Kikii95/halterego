"use client";

import { normaliser, type Repas } from "@/lib/foods";
import type { GroupeStock } from "@/lib/server/services/stock.service";
import { LigneProduit } from "./LigneProduit";
import type { StockEtat } from "./useStock";

// Une catégorie du stock : son nom et son nombre de produits en étiquette, puis ses lignes sur une surface.

interface GroupeProduitsProps {
  groupe: GroupeStock;
  stock: StockEtat;
  repasPropose: Repas;
}

export function GroupeProduits({ groupe, stock, repasPropose }: GroupeProduitsProps) {
  const titre = `categorie-${normaliser(groupe.categorie).replaceAll(" ", "-")}`;
  return (
    <section className="stock__categorie" aria-labelledby={titre}>
      <h2 id={titre} className="libelle m-0">
        {groupe.categorie} · {groupe.produits.length}
      </h2>
      <ul className="surface produits">
        {groupe.produits.map((p) => (
          <li key={p.id}>
            <LigneProduit produit={p} stock={stock} repasPropose={repasPropose} />
          </li>
        ))}
      </ul>
    </section>
  );
}
