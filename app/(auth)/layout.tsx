import type { ReactNode } from "react";
import { APP } from "@/core/constants";
import { AnneauMarque } from "@/components/signature/AnneauMarque";
import { Embleme } from "@/components/signature/Embleme";

const PART_MARQUE = 0.72;

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="entree">
      <div className="entree__marque">
        <div className="entree__instrument">
          <AnneauMarque part={PART_MARQUE}>
            <Embleme className="entree__embleme" />
          </AnneauMarque>
        </div>
        <h1 className="titre-ecran entree__nom">{APP.NAME}</h1>
        <p className="entree__devise">{APP.TAGLINE}</p>
      </div>
      <div className="entree__formulaire">{children}</div>
    </main>
  );
}
