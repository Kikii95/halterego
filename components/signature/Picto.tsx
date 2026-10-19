import type { SVGProps } from "react";

// Pictogrammes au trait d'acier (DA § 7) : 1,75 px à 24 px, extrémités carrées, angles vifs, sans remplissage.
const TRACES = {
  jour: (
    <>
      <rect x="3" y="6" width="18" height="12" />
      <path d="M7 9v6M10 9v6M14 9h3v6h-3" />
    </>
  ),
  seance: (
    <>
      <path d="M1 12h22" />
      <rect x="5" y="6" width="2.5" height="12" />
      <rect x="16.5" y="6" width="2.5" height="12" />
      <rect x="3" y="8.5" width="2" height="7" />
      <rect x="19" y="8.5" width="2" height="7" />
    </>
  ),
  repas: (
    <>
      <circle cx="11" cy="12" r="7" />
      <circle cx="11" cy="12" r="3.5" />
      <path d="M21 4v16M21 4c-1.6 1-2 3-2 6h2" />
    </>
  ),
  bilan: <path d="M3 20h18M3 4v16M6 15l4-4 3 2 6-6" />,
  reglages: <path d="M14 4a4 4 0 0 0-4 5l-6 6 3 3 6-6a4 4 0 0 0 5-4l-2.5 1-2-2Z" />,
  visage: <path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M9 9v1.5M15 9v1.5M12 9v4h-1M9 16c1.8 1.3 4.2 1.3 6 0" />,
  cle: (
    <>
      <circle cx="8" cy="15" r="4" />
      <path d="M11 12l9-9M17 6l3 3M14 9l2 2" />
    </>
  ),
  telecharger: <path d="M12 3v12M7 10l5 5 5-5M4 20h16" />,
  corbeille: <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" />,
  horsLigne: <path d="M3 3l18 18M8.5 12.5a5 5 0 0 1 3-1.5M5 9a10 10 0 0 1 4-2.5M15.5 7.4A10 10 0 0 1 19 9M12 18h.01" />,
  lampeEteinte: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M8 8l8 8" />
    </>
  ),
  chevron: <path d="M9 5l7 7-7 7" />,
  bas: <path d="M5 9l7 7 7-7" />,
  haut: <path d="M5 15l7-7 7 7" />,
  fermer: <path d="M5 5l14 14M19 5L5 19" />,
  coche: <path d="M4 12l5 5L20 6" />,
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v6M12 7h.01" />
    </>
  ),
  bouclier: <path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6ZM8.5 12l2.5 2.5L16 9.5" />,
  rien: (
    <>
      <circle cx="10" cy="10" r="6" />
      <path d="M14.5 14.5L21 21M8 8l4 4M12 8l-4 4" />
    </>
  ),
} as const;

export type NomPicto = keyof typeof TRACES;

interface PictoProps extends SVGProps<SVGSVGElement> {
  nom: NomPicto;
}

export function Picto({ nom, className, ...props }: PictoProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={["picto size-6", className].filter(Boolean).join(" ")} {...props}>
      {TRACES[nom]}
    </svg>
  );
}
