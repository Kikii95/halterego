import Link from "next/link";
import { REGLAGE_CIBLE } from "@/core/constants";

interface LienCibleProps {
  manuelle: boolean;
}

export function LienCible({ manuelle }: LienCibleProps) {
  return (
    <Link href={REGLAGE_CIBLE.ROUTE} className="import-lien">
      {manuelle ? "Modifier ma cible" : "Régler ma cible"}
    </Link>
  );
}
