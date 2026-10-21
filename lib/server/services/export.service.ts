import { accountRepository } from "../repositories/account.repo";
import { consentRepository } from "../repositories/consent.repo";
import { profilRepository } from "../repositories/profil.repo";
import { seanceRepository } from "../repositories/seance.repo";

// Export des donnees personnelles (RGPD art. 20 — portabilite). JSON = archive structuree
// complete ; CSV = feuille plate. Chaque nouvelle table de donnees DOIT etre ajoutee ici.

export type ExportFormat = "csv" | "json";

function csvCell(value: string | number | boolean | null): string {
  const text = value == null ? "" : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

type Entrainement = Awaited<ReturnType<typeof seanceRepository.toutPourExport>>;

// Séances et séries, imbriquées : une séance porte ses séries.
function exportEntrainement({ programme, seances, series }: Entrainement) {
  return {
    programme: programme ? { programmeId: programme.programmeId, choisiA: programme.choisiA } : null,
    seances: seances.map((s) => ({
      id: s.id,
      programmeId: s.programmeId,
      jourId: s.jourId,
      debutA: s.debutA,
      finA: s.finA,
      series: series
        .filter((x) => x.seanceId === s.id)
        .map(({ exerciceId, position, numero, chargeKg, reps, faiteA }) => ({ exerciceId, position, numero, chargeKg, reps, faiteA })),
    })),
  };
}

async function loadAll(accountId: string) {
  const [account, consents, profil, entrainement] = await Promise.all([
    accountRepository.findById(accountId),
    consentRepository.listActive(accountId),
    profilRepository.findByAccount(accountId),
    seanceRepository.toutPourExport(accountId),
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
    ...exportEntrainement(entrainement),
  };
}

// Feuille plate : une ligne par donnee (rubrique, champ, valeur, date).
async function toCsv(accountId: string): Promise<string> {
  const { consents, profil, seances } = await loadAll(accountId);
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
  for (const seance of seances) {
    for (const x of seance.series) {
      const champ = `${seance.programmeId}/${seance.jourId} · ${x.exerciceId} · série ${x.numero}`;
      rows.push(["serie", champ, `${x.chargeKg} kg × ${x.reps}`, x.faiteA.toISOString()].map(csvCell).join(","));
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
