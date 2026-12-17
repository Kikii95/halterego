import { VERSION_MAISON } from "@/core/constants";
import { accountRepository } from "../repositories/account.repo";
import { alimentRepository } from "../repositories/aliment.repo";
import { consentRepository } from "../repositories/consent.repo";
import { bilanRepository } from "../repositories/bilan.repo";
import { journalRepository } from "../repositories/journal.repo";
import { profilRepository } from "../repositories/profil.repo";
import { seanceRepository } from "../repositories/seance.repo";
import { chargerParite } from "./export-parite";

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
      notes: s.notes,
      maison: s.maison,
      series: series
        .filter((x) => x.seanceId === s.id)
        .map(({ exerciceId, position, numero, chargeKg, reps, faiteA }) => ({ exerciceId, position, numero, chargeKg, reps, faiteA })),
    })),
  };
}

type Journal = Awaited<ReturnType<typeof journalRepository.toutPourExport>>;
type AlimentsPerso = Awaited<ReturnType<typeof alimentRepository.listerPerso>>;

const pour100 = (r: { kcal: number; proteines: number; glucides: number | null; lipides: number | null }) => ({
  kcal: r.kcal,
  proteines: r.proteines,
  glucides: r.glucides,
  lipides: r.lipides,
});

// Journal alimentaire : repas (valeurs pour 100 g figées à la saisie), favoris, aliments perso, pesées.
function exportJournal({ lignes, favoris, pesees }: Journal, perso: AlimentsPerso) {
  return {
    repas: lignes.map((l) => ({ jour: l.jour, repas: l.repas, source: l.source, ref: l.ref, nom: l.nom, quantiteG: l.quantiteG, pour100g: pour100(l), noteA: l.createdAt })),
    favoris: favoris.map((f) => ({ source: f.source, ref: f.ref, nom: f.nom })),
    alimentsPerso: perso.map((a) => ({ id: a.id, nom: a.nom, portionG: a.portionG, pour100g: pour100(a), creeA: a.createdAt })),
    pesees: pesees.map((p) => ({ jour: p.jour, poidsKg: p.poidsKg, noteA: p.updatedAt })),
  };
}

async function loadAll(accountId: string) {
  const [account, consents, profil, entrainement, journal, perso, bilans, parite] = await Promise.all([
    accountRepository.findById(accountId),
    consentRepository.listActive(accountId),
    profilRepository.findByAccount(accountId),
    seanceRepository.toutPourExport(accountId),
    journalRepository.toutPourExport(accountId),
    alimentRepository.listerPerso(accountId),
    bilanRepository.toutPourExport(accountId),
    chargerParite(accountId),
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
          kcalManuelle: profil.kcalManuelle,
          proteinesManuellesG: profil.proteinesManuellesG,
          bonusSeanceKcal: profil.bonusSeanceKcal,
          tourBrasCm: profil.tourBrasCm,
          updatedAt: profil.updatedAt,
        }
      : null,
    ...exportEntrainement(entrainement),
    ...exportJournal(journal, perso),
    bilans: bilans.map(({ accountId: _compte, ...b }) => b),
    ...parite,
  };
}

// Feuille plate : une ligne par donnee (rubrique, champ, valeur, date).
async function toCsv(accountId: string): Promise<string> {
  const { consents, profil, seances, repas, pesees, bilans, planning, stock } = await loadAll(accountId);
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
  for (const s of seances) {
    rows.push([VERSION_MAISON.COLONNE_EXPORT, `${s.programmeId}/${s.jourId}`, s.maison ? VERSION_MAISON.SUFFIXE_NOM : "salle", s.debutA.toISOString()].map(csvCell).join(","));
    if (s.notes) rows.push(["note", `${s.programmeId}/${s.jourId}`, s.notes, s.debutA.toISOString()].map(csvCell).join(","));
  }
  for (const j of planning) rows.push(["planning", `${j.programmeId} · jour ${j.jourSemaine}`, j.jourId, j.updatedAt.toISOString()].map(csvCell).join(","));
  for (const p of stock) rows.push(["stock", `${p.categorie} · ${p.nom}`, p.quantite, p.updatedAt.toISOString()].map(csvCell).join(","));
  for (const l of repas) rows.push(["repas", `${l.jour} · ${l.repas} · ${l.nom}`, `${l.quantiteG} g`, l.noteA.toISOString()].map(csvCell).join(","));
  for (const p of pesees) rows.push(["pesee", p.jour, `${p.poidsKg} kg`, p.noteA.toISOString()].map(csvCell).join(","));
  for (const b of bilans) rows.push(["bilan", b.jour, `cible ${b.kcal} kcal · dépense ${b.depenseRetenue} kcal`, b.createdAt.toISOString()].map(csvCell).join(","));
  return [header, ...rows].join("\n");
}

async function toJson(accountId: string, exportedAt?: string): Promise<string> {
  const payload = { exportedAt: exportedAt ?? null, ...(await loadAll(accountId)) };
  return JSON.stringify(payload, null, 2);
}

export async function buildExport(accountId: string, format: ExportFormat, exportedAt?: string): Promise<string> {
  return format === "csv" ? toCsv(accountId) : toJson(accountId, exportedAt);
}
