import Link from "next/link";
import { Picto } from "@/components/signature/Picto";
import { buttonVariants } from "@/components/ui/button";
import { lienImprimer } from "@/lib/propositions/imprimable";
import { CopierTexte } from "./CopierTexte";

// Les deux sorties d'une fiche : copier le texte, ouvrir la version imprimable.
export function ActionsFiche({ id, texte }: { id: string; texte: string }) {
  return (
    <div className="fiche__actions">
      <CopierTexte texte={texte} />
      <Link href={lienImprimer(id)} className={buttonVariants({ variant: "outline", size: "lg" })}>
        <Picto nom="telecharger" /> Version imprimable
      </Link>
    </div>
  );
}
