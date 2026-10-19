import { accountRepository } from "../repositories/account.repo";
import { consentRepository } from "../repositories/consent.repo";

// Export des donnees personnelles (RGPD art. 20 — portabilite). JSON = archive structuree
// complete ; CSV = feuille plate. Chaque nouvelle table de donnees DOIT etre ajoutee ici.

export type ExportFormat = "csv" | "json";

function csvCell(value: string | number | boolean | null): string {
  const text = value == null ? "" : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

async function loadAll(accountId: string) {
  const [account, consents] = await Promise.all([
    accountRepository.findById(accountId),
    consentRepository.listActive(accountId),
  ]);
  return {
    account: account
      ? { email: account.email, displayName: account.displayName, timezone: account.timezone, createdAt: account.createdAt }
      : null,
    consents: consents.map((c) => ({ purpose: c.purpose, granted: c.granted, version: c.version, grantedAt: c.grantedAt })),
  };
}

async function toCsv(accountId: string): Promise<string> {
  const { consents } = await loadAll(accountId);
  const header = ["finalite", "accorde", "version", "date"].join(",");
  const rows = consents.map((c) =>
    [c.purpose, c.granted, c.version, c.grantedAt.toISOString()].map(csvCell).join(","),
  );
  return [header, ...rows].join("\n");
}

async function toJson(accountId: string, exportedAt?: string): Promise<string> {
  const payload = { exportedAt: exportedAt ?? null, ...(await loadAll(accountId)) };
  return JSON.stringify(payload, null, 2);
}

export async function buildExport(accountId: string, format: ExportFormat, exportedAt?: string): Promise<string> {
  return format === "csv" ? toCsv(accountId) : toJson(accountId, exportedAt);
}
