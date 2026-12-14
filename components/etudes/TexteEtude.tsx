import { ancreSource, decouperRenvois } from "@/lib/etudes/renvois";

// Un paragraphe des études : chaque renvoi « [3] » est un lien vers la source numérotée, en fin de page.
export function TexteEtude({ texte, classe }: { texte: string; classe?: string }) {
  return (
    <p className={classe}>
      {decouperRenvois(texte).map((s, i) =>
        s.type === "texte" ? (
          s.texte
        ) : (
          <a key={`${s.numero}-${i}`} href={`#${ancreSource(s.numero)}`} className="renvoi" aria-label={`Source ${s.numero}`}>
            [{s.numero}]
          </a>
        ),
      )}
    </p>
  );
}
