import { parseArgs } from "node:util";
import { inviteOwner } from "@/lib/server/services/auth.service";

// Base locale uniquement : cree le compte (ou renouvelle son lien) et affiche le lien de premiere
// connexion, valable 7 jours, a usage unique. En prod : `pnpm owner:setup` (ADR-0002).
const { values } = parseArgs({
  options: {
    email: { type: "string", default: "killian.sofiane@gmail.com" },
    base: { type: "string", default: "http://localhost:3000" },
  },
});

async function main(): Promise<void> {
  const email = values.email ?? "";
  const { token, created } = await inviteOwner(email);
  console.log(created ? `Compte créé : ${email}` : `Lien renouvelé pour ${email}`);
  console.log(`${values.base}/premiere-connexion/${token}`);
  process.exit(0);
}

void main();
