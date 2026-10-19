// Prepare la premiere connexion en prod (ADR-0002) : genere un jeton, range le lien complet dans
// ~/.config/halterego/premier-lien (mode 600) et n'affiche que son empreinte, a poser en OWNER_SETUP_HASH.
// Le jeton ne passe jamais par Vercel, les journaux ni le terminal.
import { createHash, randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";

const { values } = parseArgs({ options: { base: { type: "string", default: "https://halterego.vercel.app" } } });
const token = randomBytes(32).toString("base64url");
const hash = createHash("sha256").update(token, "utf8").digest("hex");
const dir = path.join(homedir(), ".config", "halterego");
await mkdir(dir, { recursive: true, mode: 0o700 });
await writeFile(path.join(dir, "premier-lien"), `${values.base}/premiere-connexion/${token}\n`, { mode: 0o600 });
console.log(hash);
