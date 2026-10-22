import Link from "next/link";
import { AnneauMarque, CadranFond } from "@/components/signature/AnneauMarque";
import { Picto } from "@/components/signature/Picto";
import { Button } from "@/components/ui/button";

const PART_VIDE = 0.04;

export default function NotFound() {
  return (
    <main className="page-signal">
      <CadranFond />
      <div className="page-signal__cadran">
        <AnneauMarque part={PART_VIDE}>
          <Picto nom="rien" />
        </AnneauMarque>
      </div>
      <p className="libelle m-0">Erreur 404</p>
      <h1 className="titre-ecran">Page introuvable</h1>
      <p className="m-0 text-texte-2">Cette page n&apos;existe pas ou a été déplacée.</p>
      <Button asChild size="lg">
        <Link href="/">Retour à aujourd&apos;hui</Link>
      </Button>
    </main>
  );
}
