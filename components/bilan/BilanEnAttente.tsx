import Link from "next/link";
import { Picto } from "@/components/signature/Picto";
import { jourLong } from "@/lib/nutrition";

// Sur Aujourd'hui : le bilan de la semaine attend d'être validé (la cible ne bouge qu'à ce moment-là).
export function BilanEnAttente({ dimanche }: { dimanche: string }) {
  return (
    <Link href="/bilan" className="surface bilan-attente" data-lueur>
      <Picto nom="bilan" />
      <span className="bilan-attente__texte">
        <span className="libelle">Bilan du {jourLong(dimanche)}</span>
        <span>Dépense mesurée et nouvelle cible à valider</span>
      </span>
      <span className="calcul__bouton">Voir</span>
    </Link>
  );
}
