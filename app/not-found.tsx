import Link from "next/link";
import { Picto } from "@/components/signature/Picto";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="page-signal">
      <Picto nom="rien" className="size-10 text-craie-2" />
      <h1 className="titre-ecran">Page introuvable</h1>
      <p className="m-0 text-craie-2">Cette page n&apos;existe pas ou a été déplacée.</p>
      <Button asChild>
        <Link href="/">Retour à aujourd&apos;hui</Link>
      </Button>
    </main>
  );
}
