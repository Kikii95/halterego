import type { ReactNode } from "react";
import { APP } from "@/core/constants";
import { Embleme } from "@/components/signature/Embleme";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="entree">
      <div className="entree__marque">
        <Embleme className="entree__embleme" />
        <h1 className="titre-ecran entree__nom">{APP.NAME}</h1>
        <p className="entree__devise">{APP.TAGLINE}</p>
      </div>
      <div className="entree__formulaire">{children}</div>
    </main>
  );
}
