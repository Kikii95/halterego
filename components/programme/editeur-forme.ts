import { EDITEUR_PROGRAMME } from "@/core/constants";
import { lireDecimal } from "@/components/shared/lire-decimal";
import type { Creneau, CreneauCompte, Exercice, Programme, VarianteCreneau } from "@/lib/training";
import type { ProgrammePersoEntree } from "@/lib/validation/programme";
import { identifiantJournee, identifiantPerso } from "./editeur-ordre";

// Le formulaire d'un programme : des textes (ce que tapent les champs), jamais des nombres à demi saisis.
// `entreeDepuisForme` le convertit en l'entrée du schéma partagé (`lib/validation/programme.ts`), `formeDepuisProgramme` fait le chemin inverse.

export type Rang = "" | "A" | "B";

export interface VarianteForme {
  exerciceId: string;
  repsMin: string;
  repsMax: string;
  chargeDepartKg: string;
  consigne: string;
  geste: string;
}

export interface CreneauForme {
  cle: string;
  exerciceId: string;
  series: string;
  repsMin: string;
  repsMax: string;
  reposS: string;
  chargeDepartKg: string;
  superset: Rang;
  zone: string;
  sousTitre: string;
  consigne: string;
  geste: string;
  variante: VarianteForme | null;
}

export interface JourForme {
  cle: string;
  // Absent tant que la journée est neuve : l'identifiant naît du nom à l'enregistrement, puis ne bouge plus (les séances le citent).
  jourId: string | null;
  nom: string;
  creneaux: CreneauForme[];
  // La version maison de la journée : null tant qu'il n'y en a pas (retirer la version = la remettre à null).
  maison: CreneauForme[] | null;
}

export type Lieu = "salle" | "maison";

export interface ProgrammeForme {
  // Absent à la création ; l'identifiant `perso-<slug>` naît du nom à l'enregistrement.
  id: string | null;
  nom: string;
  description: string;
  seancesParSemaine: string;
  jours: JourForme[];
}

let compteur = 0;
export const nouvelleCle = (): string => {
  compteur += 1;
  return `k${compteur}`;
};

const texte = (valeur: number | string | null | undefined): string => (valeur == null ? "" : String(valeur).replace(".", ","));

// Séries et fourchette d'un créneau neuf, selon ce que l'exercice se mesure : répétitions, secondes, ou une case à cocher.
export function fourchetteParDefaut(exercice?: Exercice): Pick<CreneauForme, "series" | "repsMin" | "repsMax"> {
  const d = EDITEUR_PROGRAMME;
  if (exercice?.aCocher) return { series: texte(d.CASE_A_COCHER.SERIES), repsMin: texte(d.CASE_A_COCHER.REPS), repsMax: texte(d.CASE_A_COCHER.REPS) };
  const secondes = exercice?.unite === "s";
  return {
    series: texte(d.SERIES_DEFAUT),
    repsMin: texte(secondes ? d.SECONDES_MIN_DEFAUT : d.REPS_MIN_DEFAUT),
    repsMax: texte(secondes ? d.SECONDES_MAX_DEFAUT : d.REPS_MAX_DEFAUT),
  };
}

// Ce que mesure un exercice : changer d'un genre à l'autre (reps → secondes, case à cocher) remet la fourchette par défaut.
export const genreExercice = (exercice?: Exercice): string => (exercice?.aCocher ? "case" : (exercice?.unite ?? "reps"));

export function creneauNeuf(exercice?: Exercice): CreneauForme {
  return {
    cle: nouvelleCle(),
    exerciceId: exercice?.id ?? "",
    ...fourchetteParDefaut(exercice),
    reposS: "",
    chargeDepartKg: "",
    superset: "",
    zone: "",
    sousTitre: "",
    consigne: "",
    geste: "",
    variante: null,
  };
}

export const varianteNeuve = (exerciceId: string, creneau: CreneauForme): VarianteForme => ({
  exerciceId,
  repsMin: creneau.repsMin,
  repsMax: creneau.repsMax,
  chargeDepartKg: "",
  consigne: "",
  geste: "",
});

export const jourNeuf = (nom = ""): JourForme => ({ cle: nouvelleCle(), jourId: null, nom, creneaux: [], maison: null });

export const programmeNeuf = (): ProgrammeForme => ({ id: null, nom: "", description: "", seancesParSemaine: "1", jours: [jourNeuf()] });

function varianteForme(v: VarianteCreneau): VarianteForme {
  return {
    exerciceId: v.exerciceId,
    repsMin: texte(v.repsMin),
    repsMax: texte(v.repsMax),
    chargeDepartKg: texte(v.chargeDepartKg),
    consigne: v.consigne ?? "",
    geste: v.geste ?? "",
  };
}

function creneauForme(c: Creneau): CreneauForme {
  return {
    cle: nouvelleCle(),
    exerciceId: c.exerciceId,
    series: texte(c.series),
    repsMin: texte(c.repsMin),
    repsMax: texte(c.repsMax),
    reposS: texte(c.reposS),
    chargeDepartKg: texte(c.chargeDepartKg),
    superset: c.superset ?? "",
    zone: c.zone ?? "",
    sousTitre: c.sousTitre ?? "",
    consigne: c.consigne ?? "",
    geste: c.geste ?? "",
    variante: c.variante ? varianteForme(c.variante) : null,
  };
}

export function formeDepuisProgramme(p: Programme): ProgrammeForme {
  return {
    id: p.id,
    nom: p.nom,
    description: p.description,
    seancesParSemaine: texte(p.seancesParSemaine),
    jours: p.jours.map((j) => ({ cle: nouvelleCle(), jourId: j.id, nom: j.nom, creneaux: j.creneaux.map(creneauForme), maison: j.maison?.length ? j.maison.map(creneauForme) : null })),
  };
}

// Vide : rien (le schéma l'accepte) ; du texte qui n'est pas un nombre : NaN, que le schéma refuse et dit.
export function nombreOuNul(saisie: string): number | null {
  return saisie.trim() === "" ? null : (lireDecimal(saisie) ?? Number.NaN);
}

// Un champ obligatoire resté vide vaut NaN : le schéma le refuse comme un texte illisible.
const nombreRequis = (saisie: string): number => nombreOuNul(saisie) ?? Number.NaN;
const nombreOuIndefini = (saisie: string): number | undefined => nombreOuNul(saisie) ?? undefined;
const texteOuNul = (saisie: string): string | null => (saisie.trim() === "" ? null : saisie.trim());

function varianteEntree(v: VarianteForme) {
  return {
    exerciceId: v.exerciceId,
    repsMin: nombreOuIndefini(v.repsMin),
    repsMax: nombreOuIndefini(v.repsMax),
    chargeDepartKg: nombreOuNul(v.chargeDepartKg),
    consigne: texteOuNul(v.consigne),
    geste: texteOuNul(v.geste),
  };
}

function creneauEntree(c: CreneauForme) {
  return {
    exerciceId: c.exerciceId,
    series: nombreRequis(c.series),
    repsMin: nombreRequis(c.repsMin),
    repsMax: nombreRequis(c.repsMax),
    reposS: nombreOuNul(c.reposS),
    chargeDepartKg: nombreOuNul(c.chargeDepartKg),
    superset: c.superset === "" ? null : c.superset,
    zone: texteOuNul(c.zone),
    sousTitre: texteOuNul(c.sousTitre),
    consigne: texteOuNul(c.consigne),
    geste: texteOuNul(c.geste),
    variante: c.variante ? varianteEntree(c.variante) : null,
  };
}

// Le formulaire en entrée du schéma. `pris` : identifiants de programme déjà utilisés (un nouveau programme n'en reprend aucun).
export function entreeDepuisForme(f: ProgrammeForme, pris: ReadonlySet<string>): ProgrammePersoEntree {
  const jourIds = new Set(f.jours.flatMap((j) => (j.jourId ? [j.jourId] : [])));
  const jours = f.jours.map((j) => {
    const jourId = j.jourId ?? identifiantJournee(j.nom, jourIds);
    jourIds.add(jourId);
    return { jourId, nom: j.nom, creneaux: j.creneaux.map(creneauEntree), maison: j.maison?.length ? j.maison.map(creneauEntree) : null };
  });
  return {
    id: f.id ?? identifiantPerso(f.nom, pris),
    nom: f.nom,
    description: f.description,
    seancesParSemaine: nombreRequis(f.seancesParSemaine),
    jours,
  };
}

// Un programme tel qu'il est lu, en entrée du schéma : sert à le recréer quand une suppression est annulée.
export function entreeDepuisProgramme(p: Programme): ProgrammePersoEntree {
  return entreeDepuisForme(formeDepuisProgramme(p), new Set());
}

// Les créneaux du formulaire en séries chiffrées, pour le volume prévu : une saisie illisible compte zéro série.
export const creneauxCompte = (creneaux: readonly CreneauForme[]): CreneauCompte[] =>
  creneaux.map((c) => ({ exerciceId: c.exerciceId, series: lireDecimal(c.series) ?? 0 }));
