import type { DB } from "@/db/client";
import { accountRepository } from "@/lib/server/repositories/account.repo";
import { journalRepository } from "@/lib/server/repositories/journal.repo";
import { planningRepository } from "@/lib/server/repositories/planning.repo";
import { profilRepository } from "@/lib/server/repositories/profil.repo";
import { programmePersoRepository } from "@/lib/server/repositories/programme-perso.repo";
import { propositionRepository } from "@/lib/server/repositories/proposition.repo";
import { seanceRepository } from "@/lib/server/repositories/seance.repo";
import { stockRepository } from "@/lib/server/repositories/stock.repo";

// Un compte fictif rempli dans chaque table de la parité (ADR-0005), pour les tests d'export et d'effacement.
export const NOTES = "Genou gauche un peu raide, charge réduite sur le dernier mouvement";
export const PROFIL_PARITE = {
  kcalManuelle: 2450,
  proteinesManuellesG: 155,
  bonusSeanceKcal: 200,
  tourBrasCm: 36.5,
};
export const JOURS_PROGRAMME = [{ id: "haut", nom: "Haut du corps", creneaux: [] }];

// `graine` : 8 caractères hexadécimaux, début des identifiants du compte.
export async function remplirCompte(db: DB, email: string, graine: string): Promise<string> {
  const { id } = await accountRepository.create({ email, passwordHash: "x" }, db);
  const uuid = (n: number) => `${graine}-0000-4000-8000-${String(n).padStart(12, "0")}`;
  await profilRepository.upsert(
    {
      accountId: id,
      sexe: "homme",
      naissance: "2000-01-01",
      tailleCm: 180,
      poidsKg: 80,
      masseGrassePct: null,
      activite: "moderee",
      objectif: "maintien",
      rythmePctSemaine: null,
      ...PROFIL_PARITE,
    },
    db,
  );
  await programmePersoRepository.ajouterExercice(
    { accountId: id, id: "carnet-curl", nom: "Curl fictif", primaires: ["biceps"], secondaires: [], materiel: "haltere", polyarticulaire: false },
    db,
  );
  await programmePersoRepository.ajouterProgramme(
    { accountId: id, id: "carnet-programme", nom: "Programme fictif", description: "Jeu d'essai", seancesParSemaine: 1, jours: JOURS_PROGRAMME },
    db,
  );
  await planningRepository.definirJour({ accountId: id, programmeId: "carnet-programme", jourSemaine: 1, jourId: "haut" }, db);
  await stockRepository.ajouterProduits(
    [{ id: uuid(3), accountId: id, nom: "Skyr", quantite: "2 pots", categorie: "Laitiers", kcal: 60, proteines: 10.3, unite: null }],
    db,
  );
  await propositionRepository.ajouterPropositions(
    [{ accountId: id, id: "ext-1", titre: "Séance externe", contenu: { exercices: ["squat"] } }],
    db,
  );
  await seanceRepository.ouvrirSeance(
    { id: uuid(1), accountId: id, programmeId: "carnet-programme", jourId: "haut", debutA: new Date("2026-12-01T10:00:00Z"), notes: NOTES },
    db,
  );
  await journalRepository.ajouterRepasLibre(
    { id: uuid(2), accountId: id, jour: "2026-12-01", repas: "midi", nom: "Restaurant", kcal: 800, proteines: 40, glucides: null, lipides: null },
    db,
  );
  return id;
}
