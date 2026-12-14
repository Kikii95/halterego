import { createHash } from "node:crypto";
import { CONNECTEUR_ECRITURE as C } from "@/core/constants";

// uuid v8 (RFC 9562, valeur propre à l'application) dérivé de sha256(`accountId|outil|cle`) : la même clé rejouée
// retrouve la même ligne, jamais une autre. Le compte entre dans la dérivation : deux comptes ne se heurtent pas.
export function uuidParCle(accountId: string, outil: string, cle: string): string {
  const empreinte = createHash("sha256")
    .update([accountId, outil, cle].join(C.SEPARATEUR_CLE), "utf8")
    .digest();
  const octets = Uint8Array.from(empreinte.subarray(0, C.OCTETS_UUID));
  octets[C.OCTET_VERSION] = ((octets[C.OCTET_VERSION] ?? 0) & C.MASQUE_BAS_OCTET) | C.UUID_VERSION_8;
  octets[C.OCTET_VARIANTE] = ((octets[C.OCTET_VARIANTE] ?? 0) & C.MASQUE_VARIANTE) | C.UUID_VARIANTE_RFC;
  const hex = Buffer.from(octets).toString("hex");
  const [a, b, c, d] = C.COUPES_UUID;
  return [hex.slice(0, a), hex.slice(a, b), hex.slice(b, c), hex.slice(c, d), hex.slice(d)].join("-");
}
