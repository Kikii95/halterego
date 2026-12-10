// Cree le jeton du connecteur MCP (ADR-0004) : le range dans ~/.config/halterego/mcp-jeton (mode 600)
// et n'affiche que son empreinte sha256, a poser en MCP_TOKEN_SHA256 dans le tableau de bord Vercel.
// Refuse d'ecraser un jeton existant sans --remplacer. HALTEREGO_CONFIG_DIR change le dossier (essais).
import { createHash, randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";

const PREFIXE = "hego_mcp_";
const OCTETS = 32;
const { values } = parseArgs({ options: { remplacer: { type: "boolean", default: false } } });

const dir = process.env.HALTEREGO_CONFIG_DIR ?? path.join(homedir(), ".config", "halterego");
const fichier = path.join(dir, "mcp-jeton");
const jeton = `${PREFIXE}${randomBytes(OCTETS).toString("base64url")}`;
const empreinte = createHash("sha256").update(jeton, "utf8").digest("hex");

await mkdir(dir, { recursive: true, mode: 0o700 });
try {
  await writeFile(fichier, `${jeton}\n`, { mode: 0o600, flag: values.remplacer ? "w" : "wx" });
} catch (erreur) {
  if (erreur?.code !== "EEXIST") throw erreur;
  console.error(`${fichier} existe deja : relancer avec --remplacer pour changer de jeton.`);
  process.exit(1);
}
console.log(empreinte);
