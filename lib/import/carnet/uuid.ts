import { createHash } from "node:crypto";
import { IMPORT_CARNET } from "@/core/constants";

// Identifiant déterministe (UUID v5, RFC 4122 § 4.3) : deux passages du même export donnent les mêmes identifiants,
// ce qui rend l'import rejouable (ADR-0005 § 8).

const OCTETS_UUID = 16;
const OCTET_VERSION = 6;
const OCTET_VARIANTE = 8;
const MASQUE_BAS = 0x0f;
const MASQUE_VARIANTE = 0x3f;
const VERSION_5 = 0x50;
const VARIANTE_RFC = 0x80;
const COUPES = [8, 12, 16, 20] as const;

export function uuidV5(espace: string, nom: string): string {
  const hash = createHash("sha1")
    .update(Buffer.from(espace.replaceAll("-", ""), "hex"))
    .update(nom, "utf8")
    .digest();
  const octets = Uint8Array.from(hash.subarray(0, OCTETS_UUID));
  octets[OCTET_VERSION] = ((octets[OCTET_VERSION] ?? 0) & MASQUE_BAS) | VERSION_5;
  octets[OCTET_VARIANTE] = ((octets[OCTET_VARIANTE] ?? 0) & MASQUE_VARIANTE) | VARIANTE_RFC;
  const hex = Buffer.from(octets).toString("hex");
  const [a, b, c, d] = COUPES;
  return [hex.slice(0, a), hex.slice(a, b), hex.slice(b, c), hex.slice(c, d), hex.slice(d)].join(
    "-",
  );
}

export function uuidDepuis(cle: string): string {
  return uuidV5(IMPORT_CARNET.ESPACE_UUID, cle);
}

// Clé stable d'une ligne de l'import : « carnet:<collection>:<id> » (ADR-0005 § 8). `portee` (le compte) la préfixe quand
// l'identifiant de la table est unique à toute la base : deux comptes qui importent le même export ne se heurtent pas.
export function cleCarnet(collection: string, id: string, portee?: string): string {
  const cle = `carnet:${collection}:${id}`;
  return portee ? `${portee}:${cle}` : cle;
}
