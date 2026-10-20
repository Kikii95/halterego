import { accountRepository } from "../repositories/account.repo";
import { consentRepository } from "../repositories/consent.repo";
import { profilRepository } from "../repositories/profil.repo";

// Export des donnees personnelles (RGPD art. 20 — portabilite). JSON = archive structuree
// complete ; CSV = feuille plate. Chaque nouvelle table de donnees DOIT etre ajoutee ici.

export type ExportFormat = "csv" | "json";

function csvCell(value: string | number | boolean | null): string {
  const text = value == null ? "" : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

async function loadAll(accountId: string) {
  const [account, consents, profil] = await Promise.all([
    accountRepository.findById(accountId),
    consentRepository.listActive(accountId),
    profilRepository.findByAccount(accountId),
  ]);
  return {
    account: account
      ? { email: account.email, displayName: account.displayName, timezone: account.timezone, createdAt: account.createdAt }
      : null,
    consents: consents.map((c) => ({ purpose: c.purpose, granted: c.granted, version: c.version, grantedAt: c.grantedAt })),
    profil: profil
      ? {
          sexe: profil.sexe,
          naissance: profil.naissance,
          tailleCm: profil.tailleCm,
          poidsKg: profil.poidsKg,
          masseGrassePct: profil.masseGrassePct,
          activite: profil.activite,
          objectif: profil.objectif,
          rythmePctSemaine: profil.rythmePctSemaine,
          updatedAt: profil.updatedAt,
        }
      : null,
  };
}

// Feuille plate : une ligne par donnee (rubrique, champ, valeur, date).
async function toCsv(accountId: string): Promise<string> {
  const { consents, profil } = await loadAll(accountId);
  const header = ["rubrique", "champ", "valeur", "date"].join(",");
  const rows = consents.map((c) =>
    ["consentement", c.purpose, c.granted, c.grantedAt.toISOString()].map(csvCell).join(","),
  );
  if (profil) {
    const { updatedAt, ...champs } = profil;
    for (const [champ, valeur] of Object.entries(champs)) {
      rows.push(["profil", champ, valeur, updatedAt.toISOString()].map(csvCell).join(","));
    }
  }
  return [header, ...rows].join("\n");
}

async function toJson(accountId: string, exportedAt?: string): Promise<string> {
  const payload = { exportedAt: exportedAt ?? null, ...(await loadAll(accountId)) };
  return JSON.stringify(payload, null, 2);
}

export async function buildExport(accountId: string, format: ExportFormat, exportedAt?: string): Promise<string> {
  return format === "csv" ? toCsv(accountId) : toJson(accountId, exportedAt);
}
