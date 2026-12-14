// Ce qu'on tape dans un champ numérique : virgule ou point, espaces des milliers tolérés. « 1 250,5 » → 1250.5 ; vide ou illisible → null.
export function lireDecimal(texte: string): number | null {
  const net = texte.replace(/\s/g, "").replace(",", ".");
  if (net === "") return null;
  const n = Number(net);
  return Number.isFinite(n) ? n : null;
}
