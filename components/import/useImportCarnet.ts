"use client";

import { useCallback, useRef, useState } from "react";
import { demanderApercu, lancerImport } from "@/lib/import/client";
import { lireTexteExport, refusTaille, tailleLisible, type ErreurImport, type ExportCarnet } from "@/lib/import/ecran";
import type { ApercuImport, ResultatImport } from "@/lib/server/services/import-carnet.service";

// Machine de l'écran d'import : un fichier lu dans le navigateur, son aperçu, l'import, le rapport. Le contenu du fichier
// reste dans une référence mémoire, jamais dans un stockage du navigateur, et s'efface dès l'import fait.

export type Phase = "vide" | "lecture" | "fichier" | "apercu-en-cours" | "apercu" | "import-en-cours" | "fini";

interface Etat {
  phase: Phase;
  fichier: { nom: string; taille: string } | null;
  apercu: ApercuImport | null;
  resultat: ResultatImport | null;
  erreur: ErreurImport | null;
  reprendreCible: boolean;
}

const VIDE: Etat = { phase: "vide", fichier: null, apercu: null, resultat: null, erreur: null, reprendreCible: false };

export function useImportCarnet() {
  const [etat, setEtat] = useState<Etat>(VIDE);
  const donnees = useRef<ExportCarnet | null>(null);
  const modifier = useCallback((patch: Partial<Etat>) => setEtat((e) => ({ ...e, ...patch })), []);

  const apercu = useCallback(async () => {
    if (!donnees.current) return;
    modifier({ phase: "apercu-en-cours", erreur: null });
    const r = await demanderApercu(donnees.current);
    modifier(r.ok ? { phase: "apercu", apercu: r.resultat } : { phase: "fichier", erreur: r.erreur });
  }, [modifier]);

  const choisir = useCallback(
    async (fichier: File) => {
      donnees.current = null;
      const refus = refusTaille(fichier.size);
      if (refus) return setEtat({ ...VIDE, erreur: { message: refus, action: null } });
      setEtat({ ...VIDE, phase: "lecture", fichier: { nom: fichier.name, taille: tailleLisible(fichier.size) } });
      const lu = lireTexteExport(await fichier.text());
      if (!lu.ok) return setEtat({ ...VIDE, erreur: { message: lu.error, action: null } });
      donnees.current = lu.export;
      await apercu();
    },
    [apercu],
  );

  const importer = useCallback(async () => {
    if (!donnees.current) return;
    modifier({ phase: "import-en-cours", erreur: null });
    const r = await lancerImport(donnees.current, etat.reprendreCible);
    if (!r.ok) return modifier({ phase: "apercu", erreur: r.erreur });
    donnees.current = null;
    modifier({ phase: "fini", resultat: r.resultat, apercu: null });
  }, [etat.reprendreCible, modifier]);

  const recommencer = useCallback(() => {
    donnees.current = null;
    setEtat(VIDE);
  }, []);

  const reprendreCible = useCallback((reprendre: boolean) => modifier({ reprendreCible: reprendre }), [modifier]);

  return { etat, choisir, apercu, importer, recommencer, reprendreCible };
}
