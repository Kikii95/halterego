import { EmptyState } from "@/components/shared/EmptyState";
import { Picto } from "@/components/signature/Picto";
import { Button } from "@/components/ui/button";

// Stock sans produit : pourquoi il sert, et le premier geste. Recherche sans résultat : le nom est faux, pas le stock.

export function EtatStockVide({ onAjouter }: { onAjouter: () => void }) {
  return (
    <EmptyState
      title="Ton stock est vide"
      description="Note ici ce que tu as dans tes placards, avec ses kcal et ses protéines : d'un geste, un produit devient une ligne de ton journal, calculée pour la quantité mangée."
      action={
        <Button type="button" size="lg" onClick={onAjouter}>
          <Picto nom="plus" /> Ajouter un produit
        </Button>
      }
    />
  );
}

export function EtatRechercheVide({ onVider }: { onVider: () => void }) {
  return (
    <section className="stock__aucun" aria-live="polite">
      <p className="m-0 text-texte-2">Aucun produit ne porte ce nom. Vide la recherche pour tout revoir.</p>
      <Button type="button" variant="outline" size="lg" onClick={onVider}>
        Vider la recherche
      </Button>
    </section>
  );
}
