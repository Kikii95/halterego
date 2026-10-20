// Nombres à la française (espace insécable des milliers, virgule décimale). L'espace fine de Intl est remplacée :
// Hanken Grotesk ne la dessine pas et les grands chiffres se collaient (« 3021 »).

export function nombre(n: number, decimales = 0): string {
  return new Intl.NumberFormat("fr-FR", { maximumFractionDigits: decimales, minimumFractionDigits: 0 })
    .format(n)
    .replace(/\u202f/g, "\u00a0");
}

export function signe(n: number, decimales = 0): string {
  const texte = nombre(Math.abs(n), decimales);
  if (n > 0) return `+${texte}`;
  return n < 0 ? `−${texte}` : texte;
}
