import { createHash, timingSafeEqual } from "node:crypto";
import { CONNECTEUR } from "@/core/constants";
import { AppError } from "@/core/errors";
import { settings } from "@/core/settings";
import { accountRepository } from "../repositories/account.repo";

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

let enMemoire: { email: string; id: string } | null = null;

// Le compte du connecteur est celui de OWNER_EMAIL (ADR-0004 § 3) ; aucun outil ne reçoit d'identifiant de compte.
// L'id est gardé en mémoire de l'instance tant que l'adresse ne change pas.
export async function compteDuConnecteur(): Promise<string> {
  const email = settings.ownerEmail;
  if (enMemoire?.email === email && email) return enMemoire.id;
  const compte = email ? await accountRepository.findByEmail(email) : null;
  if (!compte) throw new AppError("not_found", CONNECTEUR.MESSAGE_COMPTE_INTROUVABLE);
  enMemoire = { email, id: compte.id };
  return compte.id;
}
