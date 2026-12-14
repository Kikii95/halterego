"use client";

import Link from "next/link";
import { Picto } from "@/components/signature/Picto";
import { Button } from "@/components/ui/button";
import type { Aliment } from "@/lib/foods";
import type { AlimentRecent } from "@/lib/server/services/journal.service";
import { ListeAliments } from "./ListeAliments";
import { useRecherche } from "./useRecherche";

// La recherche en tête de l'écran Repas (HANDOFF) ; sans requête, tes récents et tes favoris prennent la place.

interface RechercheProps {
  recents: AlimentRecent[];
  favoris: Aliment[];
  onChoisir: (a: Aliment) => void;
  onLibre: () => void;
}

export function Recherche({ recents, favoris, onChoisir, onLibre }: RechercheProps) {
  const r = useRecherche();
  return (
    <div className="recherche">
      <form
        role="search"
        className="recherche__champ"
        onSubmit={(e) => {
          e.preventDefault();
          r.chercherOff();
        }}
      >
        <Picto nom="loupe" className="recherche__picto" />
        <input
          type="search"
          value={r.requete}
          onChange={(e) => r.setRequete(e.target.value)}
          placeholder="Riz, poulet, skyr…"
          aria-label="Chercher un aliment"
          enterKeyHint="search"
          autoComplete="off"
        />
        {r.enCours ? <span className="recherche__veille" aria-hidden /> : null}
      </form>
      <Button type="button" variant="outline" size="lg" className="w-full" onClick={onLibre}>
        <Picto nom="plus" /> Repas libre : kcal et protéines
      </Button>
      {r.erreur ? (
        <p className="recherche__erreur" role="alert">
          {r.erreur}
        </p>
      ) : null}
      {r.active ? (
        <>
          <ListeAliments titre="Tes aliments et Ciqual" aliments={r.resultats} onChoisir={onChoisir} vide={r.enCours ? "…" : "Rien dans Ciqual ni dans tes aliments."} />
          {r.off ? <ListeAliments titre="Open Food Facts" aliments={r.off} onChoisir={onChoisir} vide="Aucun produit complet trouvé." /> : null}
          <div className="recherche__plus">
            {r.off ? null : (
              <Button type="button" variant="outline" size="lg" onClick={r.chercherOff} disabled={r.offEnCours}>
                {r.offEnCours ? "Recherche dans Open Food Facts…" : "Chercher dans Open Food Facts"}
              </Button>
            )}
            <Button asChild variant="ghost" size="lg">
              <Link href={`/repas/aliment?nom=${encodeURIComponent(r.requete.trim())}`}>
                <Picto nom="plus" /> Créer cet aliment
              </Link>
            </Button>
          </div>
        </>
      ) : (
        <>
          <ListeAliments titre="Favoris" aliments={favoris} onChoisir={onChoisir} />
          <ListeAliments titre="Récents" aliments={recents} onChoisir={onChoisir} vide="Tes aliments notés apparaîtront ici, avec leur dernière quantité." />
        </>
      )}
    </div>
  );
}
