"use client";

import { useRef, useState } from "react";
import { Picto } from "@/components/signature/Picto";
import { Button } from "@/components/ui/button";

// « Copier le texte » : le texte brut de la fiche vers le presse-papiers, avec un retour visible et annoncé.
// Le texte vient du serveur avec la page ; rien n'est gardé dans le navigateur.

type Retour = { ok: boolean; texte: string } | null;

const COPIE_FAITE = "Texte copié.";
const COPIE_REFUSEE = "Copie refusée par le navigateur. Réessaie d'un toucher sur le bouton.";

export function CopierTexte({ texte }: { texte: string }) {
  const [retour, setRetour] = useState<Retour>(null);
  const bouton = useRef<HTMLButtonElement>(null);

  async function copier() {
    try {
      await navigator.clipboard.writeText(texte);
      setRetour({ ok: true, texte: COPIE_FAITE });
    } catch {
      setRetour({ ok: false, texte: COPIE_REFUSEE });
    }
    bouton.current?.focus({ preventScroll: true });
  }

  return (
    <div className="copier">
      <Button ref={bouton} type="button" size="lg" onClick={copier}>
        <Picto nom={retour?.ok ? "coche" : "recopier"} /> Copier le texte
      </Button>
      <p className={retour?.ok ? "copier__retour copier__retour--ok" : "copier__retour"} role="status">
        {retour?.texte ?? ""}
      </p>
    </div>
  );
}
