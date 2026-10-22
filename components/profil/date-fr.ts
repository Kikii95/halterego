// Date française JJ/MM/AAAA <-> ISO AAAA-MM-JJ, pour le champ de date de naissance.

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;
const FR = /^(\d{2})\/(\d{2})\/(\d{4})$/;

export function versFr(iso: string): string {
  const m = ISO.exec(iso);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : "";
}

export function versIso(fr: string): string {
  const m = FR.exec(fr);
  if (!m) return "";
  const iso = `${m[3]}-${m[2]}-${m[1]}`;
  const d = new Date(`${iso}T12:00:00Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== iso ? "" : iso;
}

// Les barres se posent seules pendant la frappe : 14032005 → 14/03/2005.
export function masque(brut: string): string {
  const c = brut.replace(/\D/g, "").slice(0, 8);
  return [c.slice(0, 2), c.slice(2, 4), c.slice(4)].filter(Boolean).join("/");
}
