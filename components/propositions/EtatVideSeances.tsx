import Link from "next/link";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { PROPOSITIONS_ECRAN } from "@/core/constants";

// Deux états vides, deux raisons : aucune séance rangée (première action : l'import du carnet) ou aucune qui corresponde.

export function EtatVideAucuneSeance() {
  return (
    <EmptyState
      title="Aucune séance à proposer pour l'instant"
      description="Les séances que tu prépares pour d'autres se rangent ici, prêtes à copier. Elles viennent de l'import de ton carnet, ou du connecteur quand tu les écris avec Claude."
      action={
        <Button asChild size="lg">
          <Link href={PROPOSITIONS_ECRAN.ROUTE_IMPORT}>Importer le carnet</Link>
        </Button>
      }
    />
  );
}

export function EtatVideAucunResultat({ recherche }: { recherche: string }) {
  return (
    <EmptyState
      title="Aucune séance ne correspond"
      description={`Rien dans les titres ni les « pour qui » avec « ${recherche} ». Les accents et la casse ne comptent pas : essaie un mot plus court.`}
      action={
        <Button asChild variant="outline" size="lg">
          <Link href={PROPOSITIONS_ECRAN.ROUTE_LISTE}>Effacer la recherche</Link>
        </Button>
      }
    />
  );
}
