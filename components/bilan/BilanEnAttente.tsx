import Link from "next/link";
import { Picto } from "@/components/signature/Picto";
import { jourCourt } from "@/lib/nutrition";

// Sur Aujourd'hui : le bilan de la semaine attend d'être validé (la cible ne bouge qu'à ce moment-là).
export function BilanEnAttente({ dimanche }: { dimanche: string }) {
  return (
    <Link href="/bilan" className="surface bilan-attente" data-lueur>
      <Picto nom="bilan" />
      <span className="bilan-attente__texte">
        <span className="libelle">Bilan du {jourCourt(dimanche)} à valider</span>
        <span className="bilan-attente__detail">Dépense mesurée et nouvelle cible</span>
      </span>
      <span className="calcul__bouton">Voir</span>
    </Link>
  );
}
