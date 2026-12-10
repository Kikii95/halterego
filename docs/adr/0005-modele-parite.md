# ADR-0005 — Modèle de données de la parité avec le carnet

Date : 10/12/2026 · Statut : proposé

## Contexte

Killian a décidé le 10/12 qu'HaltèrEgo remplace la page « Carnet Muscu » (`design/carnet-muscu/`) dans cet ordre :
parité de fonctions, import unique de l'export du carnet, bascule. Le relevé de parité (65 fonctions, 8 collections)
montre que le modèle actuel ne peut accueillir ni les programmes du carnet, ni ses repas, ni son stock :

- les programmes vivent dans le code (`lib/training/programmes.ts:14`) ; la base ne garde que leur identifiant
  (`db/schema/seance.ts:10-16`, `:26-27`) et la validation refuse tout autre identifiant (`lib/validation/seance.ts:13-17`, `:23`) ;
- `Creneau` n'a ni repos, ni superset, ni variante, ni zone, ni consigne (`lib/training/types.ts:30-35`) ; `Exercice` n'a ni
  unité ni case à cocher (`types.ts:20-27`) ;
- `planJour` écarte en silence tout exercice absent du catalogue (`lib/training/plan.ts:63-64`), comme le suivi des plateaux
  qui ne lit que les programmes du code (`lib/server/services/entrainement-suivi.service.ts:33-41`) ;
- une ligne de repas exige un aliment dosé en grammes et ses quatre valeurs pour 100 g (`db/schema/journal.ts:8-13`, `:52-67`),
  alors que le carnet note des kcal et protéines absolues, sans glucides ni lipides (`calculs-nutrition.js:34-37`, `nutrition-etat.js:20-31`) ;
- la cible est toujours calculée (`lib/server/services/cibles.service.ts:7-11`), le carnet l'a réglée à la main avec un bonus
  les jours de séance (`calculs-nutrition.js:22-32`).

Contraintes du projet : migrations additives seulement (ADR-0003, `scripts/migrations-additives.mjs:6-13`), toute table dans
l'export et l'effacement, route ≤ 20 lignes, moteurs purs testés par vecteurs, mono-utilisateur (ADR-0002).

## Décision

### 1. Programmes personnels : document JSON validé, exercices personnels en table

- **`exercice_perso`** (une ligne par exercice hors catalogue) et **`programme_perso`** (un programme = un document `jours`
  en `jsonb`, validé par Zod à l'écriture et à la lecture). Les identifiants sont du texte préfixé (`perso-…` créés dans
  l'appli ou par le connecteur, `carnet-…` créés par l'import) : ils ne croisent jamais ceux du code, ce qu'un test vérifie.
- **`seance.programmeId` et `programme_actif.programmeId` ne changent pas de type** : ils portent un identifiant du code ou
  un identifiant perso. `serie.exerciceId` porte de même un identifiant du catalogue ou d'`exercice_perso`. La variante
  faite s'y lit directement (le carnet range déjà les séries sous l'identifiant de la variante, `seance-etat.js:39`,
  `calculs.js:41`).
- **Un programme du carnet devient une journée** : l'import crée un programme perso `carnet-programme` dont les journées
  sont `dospecs`, `jambes`, `bras` (ordre = `ordre`). Le modèle « programme → journées » d'HaltèrEgo reste unique.
- **`Creneau` s'étend par champs facultatifs** (les trois programmes du code restent valides sans retouche) :
  `reposS`, `chargeDepartKg`, `superset`, `zone`, `consigne`, `geste`, `sousTitre`, `variante`. `Exercice` gagne `unite`
  (`reps` ou `s`) et `aCocher` ; `Muscle` gagne `avant-bras` ; `Materiel` gagne `autre` (clé ajoutée à
  `ENTRAINEMENT.INCREMENT_KG`, d'où le type est tiré, `types.ts:18`).
- **Le catalogue devient une dépendance injectée** : `planJour(jour, historique, { catalogue, semaineAllegee })`, où
  `catalogue` = `CATALOGUE` ∪ `exercice_perso` du compte, résolu par un service `programmes.service.ts`
  (`programmeDuCompte`, `catalogueDuCompte`). Plus aucun exercice écarté en silence : inconnu = erreur typée.
- **Progression et plateau d'un exercice hors catalogue** : mêmes règles qu'au catalogue, au pas de charge de son matériel
  (`plan.ts:23-26`). Trois exceptions : `aCocher` → ni proposition, ni plateau, ni volume, ni record ; `unite: "s"` →
  double progression sur la durée sans montée de charge (nouveau motif `maintien` au haut de la fourchette), pas de
  plateau ni de record ; `chargeDepartKg` remplace `chargeDepart(ex)` (`plan.ts:29-32`) à la première séance. Le repos réglé
  (`reposS`) prime sur le repos dérivé (`plan.ts:36-39`) ; 0 dans un superset sauf au dernier ; au moins
  `REPOS_FIN_EXERCICE_S` après la dernière série (règle du carnet, `calculs.js:132-136`).
- Validation : les schémas Zod ne vérifient plus que la forme ; l'existence du programme, de la journée et de l'exercice
  est vérifiée par le service (lecture asynchrone), car `refine` synchrone ne voit que le code (`lib/validation/seance.ts:13`).
- Pas d'éditeur de programme dans l'appli avant la bascule : le carnet n'en a pas non plus (`CONVENTIONS.md:42-46`,
  collection écrite par un autre auteur). Écrivent : l'import, puis le connecteur (ADR-0004, hors de cet ADR).

Écarté : tables relationnelles `programme_jour` / `programme_creneau` : quatre tables et des jointures pour un document lu
et écrit toujours en entier, et chaque champ facultatif du carnet deviendrait une colonne.

### 2. Planning par jour de semaine : table `planning_jour`, bande calculée

- `planning_jour (account_id, programme_id, jour_semaine 1 = lundi … 7 = dimanche, jour_id)`, clé sur les trois premiers.
  Absence de ligne = repos. Le planning est rangé par programme : changer de programme puis revenir le retrouve.
- Séance du jour (`getEtatSeance`) : séance en cours, sinon journée planifiée aujourd'hui, sinon rotation actuelle
  (`plan.ts:94-99`). Le choix d'une autre journée pour une séance devient un paramètre, sans changer le programme actif.
- Bande de la semaine : moteur pur `lib/training/semaine.ts` (`semaine(aujourdHui, seancesParJour, planning)` → états
  `faite`, `en-cours`, `manquee`, `prevue`, `repos`, même règle que `calculs.js:153-169`).

Écarté : colonne `jsonb` sur `programme_actif` : le planning disparaîtrait à chaque changement de programme.

### 3. Cible à la main et bonus des jours de séance : trois colonnes nullables sur `profil`, moteur pur

- `profil` gagne `kcal_manuelle`, `proteines_manuelles_g`, `bonus_seance_kcal` (entiers nullables). Tout à `null` = cible
  calculée, comportement actuel inchangé.
- Moteur pur `lib/nutrition/cible-du-jour.ts` : `cibleDuJour(calculee, reglage, jourDeSeance, entree)` rend
  `{ ...Cibles, source: "calculee" | "manuelle", bonusKcal, cibleCalculeeKcal }` et ses étapes (« Base réglée à la main »,
  « Bonus jour de séance », total). Protéines à la main si réglées ; lipides recalculés sur la cible retenue
  (`lib/nutrition/macros.ts`), glucides = reste. L'écran affiche « réglée à la main » et, dépliée, la cible calculée à côté.
- **Le bonus ne s'applique qu'à une base réglée à la main.** En mode calculé, la dépense mesurée inclut déjà les jours
  d'entraînement : un bonus la compterait deux fois.
- Jour de séance = une séance notée ce jour, ou jour à venir planifié (même règle que `calculs-nutrition.js:22-25`) ; sans
  planning, seulement la séance notée.
- **Le bilan du dimanche ne casse pas** : la dépense mesurée vient des pesées et des apports (`bilan.service.ts:31-49`),
  jamais de la cible. Cohabitation : (a) valider un bilan fige toujours la dépense et la cible *calculée*
  (`bilan.service.ts:121-135`) et ne touche jamais le réglage à la main ; (b) `cibleActuelleKcal`, qui sert au seuil
  « jour noté » à 40 % et à la phrase de comparaison (`lib/nutrition/bilan.ts:29`, `:89`, `:110`), devient la base en
  vigueur (manuelle si réglée, bonus exclu) ; (c) quand le réglage à la main est actif, l'écran du bilan montre
  « cible calculée : X, non appliquée (réglée à la main) » et propose « revenir au calcul » (remet `kcal_manuelle` à null).

Écarté : table `reglage_cible` à part : une ligne par compte comme `profil`, une jointure de plus pour trois nombres.

### 4. Repas libre : nouvelle source `libre` dans `ligne_repas`, glucides et lipides nullables

- `source_aliment` gagne la valeur `libre` (ajout de valeur d'énum, additif). `ligne_repas.glucides` et `ligne_repas.lipides`
  deviennent nullables (`DROP NOT NULL`, accepté par `scripts/migrations-additives.mjs:6-13`) ; les colonnes de
  `ligne_repas` cessent d'utiliser le `pour100` partagé (`journal.ts:8-13`), qui reste obligatoire pour `aliment_perso`,
  `aliment_off` et `favori`.
- Convention : une ligne `libre` vaut 100 g d'elle-même (`quantite_g = 100`, `kcal` et `proteines` = valeurs du repas,
  `ref = "libre"`). Contrainte `CHECK (source::text <> 'libre' OR quantite_g = 100)` (comparaison en texte pour ne pas
  utiliser la nouvelle valeur d'énum dans la transaction qui l'ajoute ; si le migrateur passe tout dans une transaction :
  non vérifié). Ainsi `kcalParJour` (`journal.repo.ts:92-94`), les totaux, « copier hier », les récents, l'export et le bilan
  comptent le repas libre sans aucune retouche.
- Le type `LigneRepasRecord.glucides` devient `number | null` : `pnpm typecheck` désigne chaque lecteur à adapter (totaux de
  glucides et lipides marqués « partiels » quand une ligne libre en manque).
- Écran : modifier un repas libre = nom, kcal, protéines, créneau (fonction de dépôt `modifierLibre`) ; jamais la quantité.

Écarté : table `repas_libre` à part : sémantique plus propre, mais chaque total (`kcalParJour`, journée, résumé, copie,
récents, export, bilan) devrait unir deux tables, et un oubli fausserait le bilan sans qu'aucun contrôle ne le voie.

### 5. Stock d'aliments : table `produit_stock`

- `produit_stock (id uuid, account_id, nom, quantite texte libre, categorie texte, kcal, proteines, unite, created_at,
  updated_at)` ; kcal et protéines pour 100 g, ou par unité si `unite` est posée (`calculs-nutrition.js:85-90`). Catégories
  de la liste `STOCK.CATEGORIES` à la saisie, catégorie inconnue gardée à l'import.
- « En faire un repas » écrit une ligne `libre` (nom « produit · quantité », kcal et protéines calculés par un moteur pur
  `lib/nutrition/stock.ts`), comme le carnet (`calculs-nutrition.js:158-163`). Retrait annulable = suppression puis
  réécriture de la même ligne (identifiant gardé par l'écran).

Écarté : étendre `aliment_perso` (quantité, catégorie, unité) : un aliment perso est une référence nutritionnelle, le
stock est un inventaire ; les mêler changerait la recherche d'aliments.

### 6. Notes, séance d'un jour passé, suppression, tour de bras

- Notes : colonne `seance.notes` texte nullable ; écrite par une route dédiée (rejouable, dernière écriture gagne).
- Jour passé : l'écran envoie un `debutA` choisi ; la borne `SAISIE_SEANCE.RETARD_MAX_JOURS` reste (`core/constants.ts:80`,
  appliquée par `seance-ecriture.service.ts:22-30`). Compromis : au-delà de cette borne, pas de saisie (le carnet n'en a pas).
- Suppression d'une séance : suppression réelle (séries en cascade, `seance.ts:40-42`) ; le service rend la séance et ses
  séries, l'écran garde ce paquet le temps de l'annonce et le renvoie à `restaurer` pour annuler (identifiants tirés par
  le téléphone, réécriture sans doublon).
- Tour de bras : colonne `profil.tour_bras_cm` nullable, une valeur comme au carnet (`reglages-vue.js:42`).

Écarté : suppression douce (`supprimee_a`) : une donnée de santé « supprimée » resterait en base et dans l'export.

### 7. Séances à proposer en base, dossier d'études dans le dépôt

- `seance_a_proposer (account_id, id texte, titre, contenu jsonb, cree_a, created_at, updated_at)` : documents écrits à
  l'usage par un autre auteur (l'import, puis le connecteur), lus de façon tolérante (port de `calculs-seances.js:37-51` en
  moteur pur `lib/propositions/fiche.ts`). Copie du texte côté écran ; PDF par une feuille d'impression (`@media print`),
  sans bibliothèque ni CDN ; liens cliquables dans le PDF iOS : non vérifié.
- Dossier d'études : contenu fixe, versionné en TypeScript typé (`content/etudes/*.ts`, sources citées), relu en revue.
- Point de vigilance ADR-0002 : le champ `pour` peut nommer un tiers ; on ne stocke que ce que la fiche affiche.

Écarté : séances à proposer versionnées dans le dépôt : chaque fiche exigerait un commit et un déploiement. Écarté : études
en base : contenu sans saisie, qui doit passer en revue de code.

### 8. Import unique : service pur + route, rejouable sans doublon

- Où : moteur pur `lib/import/carnet/*.ts` (lecture tolérante de l'export, correspondances, conversion en lignes), service
  `import-carnet.service.ts` (transaction unique, vérifie le consentement `store_health_data`), route
  `app/api/import/carnet/route.ts` (POST JSON, `?essai=1` = aperçu sans écriture, rapport chiffré). Le connecteur (ADR-0004)
  pourra appeler le même service. Écarté : script local : la base de prod n'est pas joignable du poste (ADR-0003, variables
  « Sensitive »). Écarté : action serveur : limite de corps par défaut trop basse pour un export de taille inconnue.
- Idempotence : chaque identifiant est tiré de l'identifiant du carnet (`uuidDepuis("carnet:<collection>:<id>")`, hachage
  SHA-1 au format UUID v5 sous l'espace `IMPORT_CARNET.ESPACE_UUID`) et chaque insertion est `ON CONFLICT DO NOTHING`.
  Rejouer l'import n'ajoute rien ; une donnée déjà dans HaltèrEgo gagne toujours.
- Correspondance champ par champ (export = `{logs, plan, meals, stock, settings, weights, programmes, seances_externes}`,
  `donnees.js:121-124`) :

| Carnet | HaltèrEgo | Règle |
|---|---|---|
| `programmes[]` (vide → `PROGRAMMES_EMBARQUES`, comme `calculs.js:27-34`) | `programme_perso` `carnet-programme` | une journée par document (`id` → `jourId`, `name` → `nom`, ordre par `ordre`) |
| `ex[]` `{z}` | `Creneau.zone` des créneaux suivants | |
| `ex[]` `id`, `n`, `g`, `unit`, `chk` | `exercice_perso` `carnet-<id>` ou id du catalogue | table de correspondance relue par Killian (`lib/import/carnet/correspondance.ts`) ; `g` → muscles (`Ischios / fessiers` → ischios + fessiers, `Avant-bras` → avant-bras) ; matériel inconnu → `autre` |
| `s`, `lo`, `hi`, `kg`, `rest`, `ss`, `tip`, `q`, `sub` | `series`, `repsMin`, `repsMax`, `chargeDepartKg`, `reposS`, `superset`, `consigne`, `geste`, `sousTitre` | `chk` → `series = 1` |
| `alt{…}` | `Creneau.variante` | champs de `alt` posés sur ceux de la base (`calculs.js:36-40`) |
| `plan.days{0-6}` | `planning_jour` | 0 (dimanche) → 7, sinon identique |
| `logs[<jour>_<clé>]` | `seance` | `programmeId = carnet-programme`, `jourId = session`, `debutA = start` (sinon midi du jour, Europe/Paris), `finA = end`, `notes` |
| `logs.sets{exId:[{kg,reps,done}]}` | `serie` | séries `done` seules ; `numero` = rang + 1 ; `position` = rang du créneau (base ou variante), sinon à la suite ; `faiteA` réparties entre `debutA` et `finA` ; case cochée = série à 0 × 0 |
| `meals[]` | `ligne_repas` `libre` | `slot` → `repas` (Petit-déj → matin…) ; créneau inconnu → créneau de l'heure de `ts` (`calculs-nutrition.js:95-103`) ; `ts` → `created_at` |
| `stock[]` | `produit_stock` | 1 pour 1 |
| `weights[]` | `pesee` | 1 pour 1, pesée existante gardée |
| `settings` | `profil` | `arm` → `tour_bras_cm` si vide ; `kcal`, `prot`, `bonus` montrés dans l'aperçu, appliqués seulement si Killian coche « reprendre la cible du carnet » ; poids, taille, âge jamais écrasés |
| `seances_externes[]` | `seance_a_proposer` | `titre` en colonne, document entier en `contenu` |

- Ce qui se perd, dit dans le rapport : `swap` (la variante reste lisible par `serie.exerciceId`) ; l'heure réelle de chaque
  série ; les séries non validées ; le libellé d'un créneau inconnu ; `sessions` (remplacé par le planning) ; `age`, `weight`,
  `height` si un profil existe ; tout champ inconnu posé par un autre auteur. Sans profil HaltèrEgo, l'import refuse
  (sexe, activité, objectif absents du carnet).

### 9. Export, effacement, migrations

| Table ou colonne | Export (`export.service.ts`) | Effacement (`erasure.repo.ts`) |
|---|---|---|
| `exercice_perso` | `exercicesPerso` (JSON) | supprimée avec les données |
| `programme_perso` | `programmesPerso` (JSON, documents entiers) | idem |
| `planning_jour` | `planning` (JSON, CSV « planning ») | idem |
| `seance.notes` | dans `seances[]` (JSON, CSV « note ») | partie avec `seance` |
| `profil` (4 colonnes) | dans `profil` | partie avec `profil` |
| `ligne_repas` `libre` | dans `repas` (glucides, lipides `null`) | partie avec `ligne_repas` |
| `produit_stock` | `stock` (JSON, CSV « stock ») | supprimée |
| `seance_a_proposer` | `seancesAProposer` (JSON) | supprimée |

Migrations générées par `pnpm db:generate`, additives : 0005 entraînement (`exercice_perso`, `programme_perso`,
`planning_jour`, `seance.notes`) ; 0006 nutrition (valeur `libre`, colonnes de `profil`, nullabilité de `ligne_repas`,
`produit_stock`) ; 0007 contrainte `CHECK` du repas libre et `seance_a_proposer`. Aucune réécriture de ligne.

## Flux de données

Écran (`components/…`) → route ou action (≤ 20 lignes) → service (`programmes.service`, `seance*.service`,
`cibles.service`, `journal-ecriture.service`, `stock.service`, `import-carnet.service`) → moteurs purs (`lib/training/plan`,
`semaine`, `progression` ; `lib/nutrition/cible-du-jour`, `stock` ; `lib/import/carnet`) → dépôts → `db/schema`.

## Plan des constantes (`core/constants.ts`)

`ENTRAINEMENT.INCREMENT_KG.autre` (valeur à fixer, proposée égale au pas machine), `ENTRAINEMENT.REPOS_FIN_EXERCICE_S` ;
`PROGRAMME_PERSO` (`PREFIXE_PERSO`, `PREFIXE_CARNET`, `JOURS_MAX`, `CRENEAUX_MAX`) ; `PLANNING` (`LUNDI`, `DIMANCHE`) ;
`CIBLE_MANUELLE` (bornes de saisie kcal, protéines, bonus : valeurs à fixer) ; `REPAS_LIBRE.QUANTITE_CONVENTION_G` ;
`STOCK` (`CATEGORIES`, `CATEGORIE_DEFAUT`, `NOM_MAX`) ; `IMPORT_CARNET` (`ESPACE_UUID`, `PROGRAMME_ID`, `LIMITES_CRENEAUX`,
`TAILLE_MAX_OCTETS`) ; `PROPOSITIONS.RECHERCHE_VIDEO`. Erreurs : `AppError` existant (`validation_error`, `not_found`,
`forbidden`), aucun nouveau code.

## Esquisses

```ts
// lib/training/types.ts (ajouts)
export type Unite = "reps" | "s";
export interface VarianteCreneau { exerciceId: string; repsMin?: number; repsMax?: number; chargeDepartKg?: number | null; consigne?: string | null; geste?: string | null }
export interface Creneau {
  exerciceId: string; series: number; repsMin: number; repsMax: number;
  reposS?: number | null; chargeDepartKg?: number | null; superset?: string | null; zone?: string | null;
  consigne?: string | null; geste?: string | null; sousTitre?: string | null; variante?: VarianteCreneau | null;
}
export type CatalogueExercices = ReadonlyMap<string, Exercice>;
export type MotifProgression = "premiere" | "monte" | "progresse" | "consolide" | "allege" | "maintien";
```

```ts
// db/schema/programme.ts (nouveau)
exercice_perso    (account_id uuid FK cascade, id text, nom text, primaires jsonb, secondaires jsonb, materiel text,
                   polyarticulaire bool, unite text default 'reps', a_cocher bool default false, created_at, updated_at) PK(account_id, id)
programme_perso   (account_id, id text, nom text, description text, seances_par_semaine int, jours jsonb, created_at, updated_at) PK(account_id, id)
planning_jour     (account_id, programme_id text, jour_semaine smallint, jour_id text, updated_at) PK(account_id, programme_id, jour_semaine)
// db/schema/stock.ts, db/schema/propositions.ts (nouveaux) : produit_stock, seance_a_proposer (voir § 5 et § 7)
```

## Conséquences

- Les trois programmes du code et toutes les séances enregistrées restent valides sans migration de données.
- `planJour`, `getEtatSeance`, `nomSeance`, `plateauxDuProgramme` et la validation des séances lisent le catalogue du compte :
  une requête de plus par écran de séance (exercices perso, quelques dizaines de lignes au plus).
- Un document `jsonb` n'a pas de contrainte relationnelle : un exercice supprimé d'`exercice_perso` laisserait un créneau
  orphelin. Règle : on n'efface jamais un exercice perso cité par un programme ou une série (le service refuse).
- Repas libre : glucides et lipides du jour deviennent « partiels » dès qu'une ligne libre en manque ; c'est dit à l'écran.
- La cible à la main cède le principe « chaque chiffre sort d'une formule » pour la base, pas pour la source : l'écran dit
  « réglée à la main » et garde la cible calculée dépliée à côté.

## Alternatives écartées (résumé)

Tables relationnelles de programmes (§ 1) ; planning en `jsonb` sur `programme_actif` (§ 2) ; table `reglage_cible` et bonus
en mode calculé (§ 3) ; table `repas_libre` (§ 4) ; stock dans `aliment_perso` (§ 5) ; suppression douce (§ 6) ; séances à
proposer dans le dépôt, études en base (§ 7) ; import par script local ou action serveur (§ 8).

## Non vérifié

Taille réelle de l'export ; transaction unique ou non du migrateur Drizzle pour les migrations en attente ; liens cliquables
d'un PDF imprimé depuis Safari iOS ; équivalences de la table de correspondance (à relire par Killian, en particulier
`lcurl` « Leg curl », `rowa` « Rowing assis poulie basse », `poul` « Extension triceps corde »).
