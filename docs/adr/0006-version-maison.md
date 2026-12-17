# ADR-0006 — Version maison au poids du corps de chaque journée

Date : 17/12/2026 · Statut : proposé

## Contexte

Killian (17/12) : « il me faudrait un équivalent à chaque séance mais en version maison poids du corps, pour compenser les
jours où je dois annuler une séance car je ne peux pas aller à la salle ». Le programme suivi est le programme personnel
importé du carnet (`carnet-programme`, ADR-0005 § 1), en base dans `programme_perso.jours` (`db/schema/programme.ts:31-44`).

Ce que l'existant impose :

- Une séance ne retient que `programmeId` et `jourId` (`db/schema/seance.ts:26-27`). La rotation lit le `jourId` de la dernière
  séance **du même programme** (`lib/server/services/seance.service.ts:146-152`), la bande de la semaine compte toute séance du
  jour comme faite (`lib/training/semaine.ts:32-37`).
- Le rattrapage d'une séance range les séries par position : les `prevus.length` premières sont les créneaux de la journée,
  la suite est « en plus » (`lib/server/services/seance-edition.service.ts:37-38`, `lib/training/rattrapage.ts:11`). Relire une
  séance contre la mauvaise liste de créneaux range mal ses séries.
- L'historique d'un exercice est lu par `exerciceId`, toutes séances confondues (`lib/server/repositories/seance.repo.ts:139-150`) :
  la dernière séance de tractions à 0 kg faite à la maison deviendrait la base de la proposition en salle
  (`lib/training/progression.ts:19-22`, charge de travail = la plus lourde de la **dernière** séance).
- Le volume réalisé par muscle se compte déjà série par série depuis le catalogue (`lib/training/suivi.ts:70-77`) : une série
  au poids du corps y compte d'office. Le volume prévu se calcule par journée (`lib/training/volume.ts:15-24`).
- Au poids du corps, la charge de départ est 0 (`lib/training/plan.ts:47-51`) et la montée de charge vaut 2,5 kg
  (`core/constants/entrainement.ts:12`) : à la maison, sans lest, la règle « monte » propose une charge impossible.
- Le plateau se juge sur charge, reps et e1RM (`lib/training/plateau.ts:49-66`) ; l'e1RM d'une série à 0 kg ne dit rien.
- `Creneau.variante` remplace **un** exercice quand le poste est pris (`lib/training/types.ts:39-48`, `plan.ts:89-105`).
- Contraintes : migrations additives (ADR-0003, `scripts/migrations-additives.mjs:6-13`), route ≤ 20 lignes, moteurs purs
  testés par vecteurs, `seance.service.ts` déjà à 297 lignes.

## Décision

### 1. La version maison vit dans la journée : `JourProgramme.maison`, une liste de créneaux

- `JourProgramme` gagne `maison?: readonly Creneau[] | null` ; le document `jours` de `programme_perso` gagne la clé `maison`
  (Zod : `z.array(creneauSchema).min(1).max(PROGRAMME_PERSO.CRENEAUX_MAX).nullish()`). Absente ou `null` = pas de version
  maison. Aucun changement de table : c'est un champ de plus dans un document `jsonb` déjà validé à la lecture.
- Une séance maison garde le **même `programmeId` et le même `jourId`** que la journée de salle : rotation, planning, bande de
  la semaine et bonus « jour de séance » restent justes sans retouche.
- Les créneaux maison ont tous les champs d'un créneau (séries, fourchette, repos, superset, consigne, geste, variante).
- Les programmes du code (`lib/training/programmes.ts`) n'ont pas de version maison : seul un programme personnel en reçoit une.
- Moteur pur `lib/training/maison.ts` : `aUneVersionMaison(jour)`, `jourDuLieu(jour, maison)` (rend la journée avec les
  créneaux maison à la place, même `id` et même `nom`) ; tout lecteur de créneaux passe par lui.

Écarté : champ `maison` par créneau, comme `variante`. Il impose un équivalent un pour un : une journée de salle a des
machines d'isolation sans équivalent au poids du corps, et la version maison a besoin d'un autre nombre d'exercices
(unilatéral, tempo) pour garder le volume par muscle. Écarté : programme maison séparé. La séance porterait un autre
`programmeId`, donc la rotation repartirait de la première journée (`seance.service.ts:146,152`) et le planning ne la
reconnaîtrait pas.

### 2. La séance enregistre le lieu : colonne `seance.maison`, migration additive 0008

- `seance.maison boolean NOT NULL DEFAULT false` (Drizzle `boolean("maison").notNull().default(false)`), générée par
  `pnpm db:generate`, appliquée par le build de prod (ADR-0003). Les séances existantes valent `false` sans réécriture de ligne.
- Le lieu est fixé à l'ouverture : l'en-tête de séance envoyé avec chaque série (`lib/validation/seance.ts:10-15`) gagne
  `maison: z.boolean().default(false)` ; `ouvrirSeance` reste `ON CONFLICT DO NOTHING` (`seance.repo.ts:35-37`), donc la première
  série décide et un rejeu ne le change pas. Le service refuse `maison: true` sur une journée sans version maison
  (`validation_error`).
- Le paquet de suppression et de restauration (`paquetSeanceSchema`) porte `maison` (défaut `false`) ; l'export ajoute la
  colonne (JSON `seances[].maison`, CSV « lieu ») ; l'effacement ne change pas (colonne de `seance`, partie avec elle).

Écarté : déduire le lieu des exercices. Tractions, dips, pompes et gainage existent dans les deux listes, une séance
rattrapée sans série n'aurait pas de lieu, et le rattrapage doit savoir quelle liste relire avant de lire ses séries.

### 3. Progression : historique séparé par lieu, pas de plateau à la maison, pas de lest imaginaire

- **Historique par lieu** : `seriesPassees` lit les séries des seules séances du lieu demandé (jointure sur `seance.maison`).
  Le plan de salle ne voit jamais une séance maison, et inversement : un exercice présent aux deux endroits (tractions) garde
  deux progressions indépendantes. Les records d'e1RM restent globaux (`seriesPourRecords`) : une série à 0 kg ne bat jamais
  un record lesté.
- **Sans lest** : `proposer` reçoit `regles: { unite?, sansLest? }` (remplace le 5e paramètre `unite`, la limite de cinq
  paramètres tient). À la maison, pour un exercice `poids-du-corps` dont la charge de travail est 0, le haut de la fourchette
  atteint donne `maintien` (motif existant) au lieu de `monte`, avec l'étape « sans lest : garde le haut de la fourchette ou
  prends la version plus dure de la consigne ». Une série notée avec un lest (> 0) suit la règle normale.
- **Plateau** : jamais calculé sur un plan maison (même traitement que `unite: "s"`, `plan.ts:84`) ; `plateauxDuProgramme`
  (`entrainement-suivi.service.ts:35-49`) ne lit que les créneaux et l'historique de salle.
- **Semaine allégée** : s'applique aussi à la maison (moitié des séries), c'est une décharge de fatigue, pas une règle de salle.
- **Volume** : le réalisé compte d'office (`suivi.ts:70-77`). Le prévu d'une version maison = `volumeJour(jourDuLieu(jour, true))`,
  affiché à côté de celui de salle dans l'éditeur ; `volumeHebdo` reste celui de la salle.

Écarté : historique commun et règle « on ignore les séries à 0 kg ». Une séance maison à 0 kg suivie d'une séance lestée
en salle donnerait encore une proposition fausse quand la maison est la dernière ; la séparation par lieu est une seule règle.

### 4. Connecteur : outil `ecrire_version_maison`, lectures enrichies

- Nouvel outil d'écriture `ecrire_version_maison` (`lib/server/mcp/outils/ecriture-programmes.ts`) : entrée
  `{ programmeId, jourId, creneaux }`, sortie `{ programmeId, jourId, creneaux: n, remplacee: boolean }`. Il **pose ou remplace**
  la version maison d'une journée d'un programme personnel ; le même appel rejoué donne le même état (comme
  `ecrire_exercice_perso`). Refus : programme du code (`validation_error`), programme ou journée absents (`not_found`),
  exercice hors catalogue du compte (`validation_error`). Aucune suppression par le connecteur (ADR-0004) : retirer une
  version maison se fait dans l'éditeur de l'appli.
- Service `lib/server/services/version-maison.service.ts` : `ecrireVersionMaison(accountId, saisie)`, lecture du programme,
  remplacement de `jours[i].maison`, `programmePersoRepository.modifierProgramme` en transaction. `ecrire_programme` peut aussi
  porter `maison` à la création (même schéma de journée) et ne réécrit toujours rien.
- Lectures (`lib/server/mcp/outils/lecture.ts`, `lecture-programmes.ts`) : `lire_programmes` rend `maison` par journée (via
  `programmeDepuisLigne`) ; `lire_seances` et `lire_seance` rendent `maison` par séance ; `lire_etat_seance` rend `maison`,
  `exercicesMaison` et `dureeMinMaison`.
- Pour qu'un exercice maison absent du catalogue existe, Claude passe d'abord par `ecrire_exercice_perso` (matériel
  `poids-du-corps`).

Écarté : réécrire tout le programme par `ecrire_programme` avec remplacement. L'outil promet de ne jamais réécrire un
programme existant (`ecriture-programmes.ts:23`) ; l'ouvrir au remplacement exposerait journées, planning et créneaux de salle.

### 5. Écran : interrupteur « À la maison » avant de commencer, éditeur à deux onglets par journée

- `getEtatSeance` rend `maison` (lieu de la séance reprise, sinon `false`) et, si la journée a une version maison,
  `exercicesMaison` et `dureeMinMaison`, planifiés avec l'historique maison. L'écran bascule **côté client**, sans requête :
  l'interrupteur marche hors ligne, comme le carnet.
- L'interrupteur « À la maison » est sur l'écran d'avant séance ; il est verrouillé dès la première série (le lieu est écrit
  dans la séance). Journée sans version maison : l'interrupteur est remplacé par « Pas de version maison » et un lien vers
  l'éditeur. Séance reprise, historique, détail et rattrapage affichent « · maison » (suffixe de `nomSeance`).
- L'éditeur de programme montre, par journée, deux onglets « Salle » et « Maison » ; l'onglet Maison crée, édite (même
  `CreneauEditeur`) ou retire la version maison, et affiche le volume prévu par muscle des deux versions.

Écarté : bascule par paramètre d'URL et rendu serveur. Une requête de plus au moment où Killian est chez lui, et rien hors ligne.

### 6. Découpage : lot back puis lot front, contrat posé par le back

Détail des fichiers et du contrat : `~/.claude/siege/dossiers/M-2612-120-halterego-maison-complements/pieces/lots-maison.md`.
Le back livre d'abord types, validation, colonne, moteur, services et connecteur, avec leurs tests ; le front ne commence
qu'avec le contrat fusionné (types de `@/lib/training`, champs de `EtatSeance`, `seanceEnteteSchema.maison`,
`jourDocumentSchema.maison`).

## Flux de données

Écran séance (interrupteur client) → file hors ligne → `POST /api/seance/serie` (en-tête `maison`) → `seance-ecriture.service`
→ `seance.repo.ouvrirSeance` → `seance.maison`. Lecture : `getEtatSeance` → `seance-historique.service` (historique par lieu)
→ `jourDuLieu` + `planJour({ maison })` → écran. Connecteur : `ecrire_version_maison` → `version-maison.service` →
`programme-perso.repo.modifierProgramme` → `programme_perso.jours[].maison`.

## Plan des constantes (`core/constants/`)

`VERSION_MAISON` (dans `entrainement.ts`) : `LIBELLE` « À la maison », `SUFFIXE_NOM` « maison », `ETAPE_SANS_LEST`
(texte de l'étape), `COLONNE_EXPORT` « lieu ». Bornes reprises de `PROGRAMME_PERSO` (`CRENEAUX_MAX`, `ID_MAX`). Erreurs :
`AppError` existant (`validation_error`, `not_found`), aucun nouveau code.

## Esquisses

```ts
// lib/training/types.ts
export interface JourProgramme { id: string; nom: string; creneaux: readonly Creneau[]; maison?: readonly Creneau[] | null }
// lib/training/maison.ts
export function aUneVersionMaison(jour: JourProgramme): boolean;
export function jourDuLieu(jour: JourProgramme, maison: boolean): JourProgramme; // maison sans version = erreur typée
// lib/training/plan.ts
export interface OptionsPlan { catalogue?: CatalogueExercices; semaineAllegee?: boolean; maison?: boolean }
// lib/training/progression.ts
export function proposer(creneau: Creneau, derniere: readonly SerieNotee[], incrementKg: number, chargeDepart: number | null,
  regles?: { unite?: Unite; sansLest?: boolean }): Proposition;
// lib/server/repositories/seance.repo.ts
export function seriesPassees(accountId: string, exerciceIds: string[],
  filtre: { exclureSeanceId: string | null; limite: number; maison: boolean }, database?: DB): Promise<SerieRecord[]>;
// lib/server/services/version-maison.service.ts
export function ecrireVersionMaison(accountId: string, saisie: unknown):
  Promise<{ programmeId: string; jourId: string; creneaux: number; remplacee: boolean }>;
```

## Conséquences

- Les séances passées, les programmes du code et l'import du carnet restent valides sans retouche (`maison` absent ou `false`).
- Une séance maison compte comme la journée du programme : bande, rotation, planning, bonus de séance et volume réalisé.
- Deux progressions par exercice partagé ; un exercice fait une fois par mois à la maison progresse lentement, c'est voulu.
- `seance.service.ts` dépasserait 300 lignes : `historique` et `exercicesDeLaJournee` partent dans `seance-historique.service.ts`.
- Une requête d'historique de plus sur l'écran de séance quand la journée a une version maison.
- Le connecteur passe à 22 outils (11 écritures) ; la carte projet et le test de la liste des outils suivent.

## Alternatives écartées (résumé)

Champ maison par créneau et programme séparé (§ 1) ; lieu déduit des exercices (§ 2) ; historique commun (§ 3) ; réécriture
du programme entier par le connecteur (§ 4) ; bascule par URL côté serveur (§ 5).

## Non vérifié

Matériel disponible chez Killian (lest, sac à dos, élastique, barre de porte) : le modèle n'en dépend pas, la règle « sans
lest » ne joue qu'à 0 kg. Rendu de l'interrupteur dans la DA v2 (`docs/direction-artistique.md`) : à choisir par le lot front.
