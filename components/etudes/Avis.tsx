import type { NiveauPreuve, TonAvis } from "@/content/etudes";

// Un avis ou un niveau de preuve se lit par sa forme et son libellé, jamais par une couleur : rond plein, anneau, croix.

const FORME_AVIS: Record<TonAvis, { forme: string; sens: string }> = {
  recommande: { forme: "rond", sens: "recommandé" },
  second_choix: { forme: "anneau", sens: "second choix" },
  a_eviter: { forme: "croix", sens: "à éviter" },
};

const FORME_NIVEAU: Record<NiveauPreuve, { forme: string; libelle: string }> = {
  solide: { forme: "rond", libelle: "preuve solide" },
  moyen: { forme: "anneau", libelle: "preuve moyenne" },
  faible: { forme: "trait", libelle: "preuve faible" },
  variable: { forme: "anneau", libelle: "Variable selon le produit" },
};

export function Avis({ libelle, ton }: { libelle: string; ton: TonAvis }) {
  const { forme, sens } = FORME_AVIS[ton];
  return (
    <span className={`avis avis--${ton}`}>
      <i className={`signe signe--${forme}`} aria-hidden />
      <span>{libelle}</span>
      <span className="sr-only"> ({sens})</span>
    </span>
  );
}

export function Preuve({ niveau }: { niveau: NiveauPreuve }) {
  const { forme, libelle } = FORME_NIVEAU[niveau];
  return (
    <span className="preuve">
      <i className={`signe signe--${forme}`} aria-hidden />
      {libelle}
    </span>
  );
}

export function LegendeNiveau({ niveau, sens }: { niveau: NiveauPreuve; sens: string }) {
  const { forme, libelle } = FORME_NIVEAU[niveau];
  return (
    <li className="niveaux__item">
      <i className={`signe signe--${forme}`} aria-hidden />
      <span>
        <span className="niveaux__mot">{libelle}</span> : {sens}
      </span>
    </li>
  );
}
