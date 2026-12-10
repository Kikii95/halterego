import { createHash, timingSafeEqual } from "node:crypto";
import { CONNECTEUR } from "@/core/constants";

export type VerdictJeton = "accepte" | "absent" | "refuse" | "desactive";

const EMPREINTE_VALIDE = new RegExp(`^[0-9a-f]{${CONNECTEUR.EMPREINTE_HEX_LONGUEUR}}$`);
const PREFIXE_ENTETE = `${CONNECTEUR.SCHEMA_AUTH} `;

const sha256 = (valeur: string): Buffer => createHash("sha256").update(valeur, "utf8").digest();

// Pur, sans base : l'absence ou la malformation de l'empreinte ferme la porte (503), jamais l'ouvre.
export function verifierJeton(entete: string | null, empreinte: string): VerdictJeton {
  const attendue = empreinte.trim().toLowerCase();
  if (!EMPREINTE_VALIDE.test(attendue)) return "desactive";
  if (!entete) return "absent";
  if (!entete.startsWith(PREFIXE_ENTETE)) return "refuse";
  const jeton = entete.slice(PREFIXE_ENTETE.length);
  if (jeton.length === 0 || /\s/.test(jeton)) return "refuse";
  const recue = sha256(jeton);
  return timingSafeEqual(recue, Buffer.from(attendue, "hex")) ? "accepte" : "refuse";
}

function ipv4EnEntier(ip: string): number | null {
  const parties = ip.split(".");
  if (parties.length !== CONNECTEUR.IPV4_OCTETS) return null;
  let entier = 0;
  for (const partie of parties) {
    if (!/^\d{1,3}$/.test(partie)) return null;
    const octet = Number(partie);
    if (octet > CONNECTEUR.OCTET_MAX) return null;
    entier = entier * (CONNECTEUR.OCTET_MAX + 1) + octet;
  }
  return entier;
}

function dansPlage(ip: number, plage: string): boolean {
  const [base = "", bitsTexte = ""] = plage.split("/");
  const debut = ipv4EnEntier(base);
  if (debut === null) return false;
  const taille = 2 ** (CONNECTEUR.IPV4_BITS - Number(bitsTexte));
  return ip >= debut && ip < debut + taille;
}

// Journalisee, jamais filtrante (ADR-0004 § 5) : les plages ont deja change une fois.
export function origineAnthropic(ip: string | null): boolean {
  if (!ip) return false;
  const entier = ipv4EnEntier(ip.trim());
  if (entier === null) return false;
  return CONNECTEUR.PLAGES_ANTHROPIC.some((plage) => dansPlage(entier, plage));
}
