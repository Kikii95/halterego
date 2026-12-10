# Parité Carnet Muscu / HaltèrEgo

Établi le 10/12/2026, en lecture seule du dépôt.

Conventions. Chemins carnet relatifs à `design/carnet-muscu/` (`src/js/…`). Chemins HaltèrEgo relatifs à la racine du dépôt.
Classement : **déjà là** (même usage), **autrement** (usage couvert par un autre mécanisme, à juger), **absente** (rien dans `app/`, `components/`, `lib/`, `db/schema/`).
Taille du manque : S (< 1 jour), M (1 à 3 jours), L (plus). Ce sont des ordres de grandeur d'usage, pas un devis ; à confirmer par l'architecte.
« Non vérifié » = je n'ai pas pu le prouver dans le code lu. Aucune valeur de santé personnelle n'a été lue ni recopiée : seuls des noms de champs.

Périmètre lu. Carnet : `CONVENTIONS.md`, `src/page.html`, `donnees.js`, `programmes.js`, `calculs*.js`, `reglages-vue.js`, `seance-etat.js`, `seance-repos.js`, `nutrition-etat.js`, `nutrition-stock.js`, listes de fonctions des autres `seance-*`, `nutrition-*`, `suivi-*`, `seances-*`, `reperes-*`. Corps de `seance-exercice.js`, `seance-semaine.js`, `suivi-*.js`, `seances-fiche.js`, `seances-pdf.js`, `seances-vue.js`, `reperes-etudes.js` : seules les signatures (numéros de ligne) ont été relevées, pas le détail d'affichage.

## 1. Vue Séance

| Fonction | Carnet | HaltèrEgo | Écart | Taille |
|---|---|---|---|---|
| Programme du jour choisi par le planning des jours de la semaine | `calculs.js:144` (`choisirProgramme`), `calculs.js:153` | **autrement** : rotation des journées du programme actif, `lib/training/plan.ts:94` (`prochainJour`), `lib/server/services/seance.service.ts:86` | HaltèrEgo enchaîne A, B, C sans calendrier ; le carnet pose un programme par jour de semaine | voir ligne « planning » |
| Un exercice déplié à la fois, flèches d'un exercice à l'autre | `calculs.js:61` (`etapes`), `calculs.js:83` (`etapeCourante`) | **déjà là** : `components/seance/Carnet.tsx:39-47`, `components/seance/EnteteExercice.tsx:6` | aucun | – |
| Saisir charge et reps, valider la série | `seance-etat.js:38` (`basculerSerie`) | **déjà là** : `components/seance/Carnet.tsx:58` (`EditeurSerie`), `app/api/seance/serie/route.ts` | aucun | – |
| « Reps vides = celles de la dernière fois » | `calculs.js:126` (`repsRetenues`), `page.html:58` | **autrement** : charge et reps cibles proposées par le moteur, `lib/training/progression.ts:49`, `lib/training/plan.ts:51` | proposition calculée au lieu d'un indice repris de la dernière séance ; effet pas identique | S |
| Corriger ou supprimer une série validée | `seance-etat.js:64` (`corrigerSerie`) | **déjà là** : `components/seance/Carnet.tsx:68-75` (`onCorriger`, `onSupprimer`), `app/api/seance/serie/supprimer/route.ts` | aucun | – |
| Rappel « dernière fois » par exercice | `calculs.js:98`, `seance-exercice.js:51` | **autrement** : `lib/server/services/seance.service.ts:50-70` (dernière séance) nourrit la proposition ; affichage du rappel lui-même non vérifié | à confirmer à l'écran | S |
| Conseil de charge (monter, garder, sous la fourchette) | `calculs.js:117` (`conseil`) | **autrement** : double progression `lib/training/progression.ts:49`, plateau et séance allégée `lib/training/plateau.ts:49,72` | HaltèrEgo va plus loin | – |
| Minuteur de repos en anneau, passer, rallonger, vibration | `seance-repos.js:19,52,64,71` ; `page.html:62-72` | **déjà là** : `components/seance/VueRepos.tsx`, `Carnet.tsx:48-56`, `components/signature/AnneauRepos.tsx` ; rallonge de 30 s (`core/constants.ts:50`) contre 15 s au carnet | rallonge 30 s au lieu de 15 s ; vibration non vérifiée | S |
| Durée de repos propre à chaque exercice ; 0 dans un superset ; au moins 90 s en fin d'exercice | `calculs.js:132` (`reposApres`), champ `rest` | **autrement** : `lib/training/plan.ts:36` (`reposS` : isolation / polyarticulaire / lourd) | durée dérivée du type d'exercice, pas réglable ; pas de repos de fin d'exercice | S |
| Supersets A puis B tenus ensemble | `calculs.js:61-74`, champ `ss` (`programmes.js:27-28`) | **absente** : `lib/training/types.ts:30` (`Creneau`) n'a aucun champ de groupement | tout à construire : modèle, écran, repos | M |
| Variante si le poste est pris (`alt`, bascule par exercice) | `calculs.js:36-41`, `seance-etat.js:73`, `seance-exercice.js:92` | **absente** : aucune occurrence de `variante`/`swap`/`alt` dans `app/`, `lib/`, `components/`, `db/schema/` | modèle de programme, écran, et trace de la variante faite dans la séance | M |
| Exercices à cocher (échauffement, cardio) et zones de matériel | `calculs.js:24` (`chk`), `calculs.js:61` (`z`), `programmes.js:3-4` | **absente** : `lib/training/types.ts:20` (`Exercice`) ; aucun échauffement ni cardio dans `lib/training/catalogue.ts` | S |
| Exercice à durée (gainage en secondes) | `programmes.js:50` (`unit: "s"`) | **absente** : `db/schema/seance.ts:50` (`reps` entier, pas d'unité) ; pas de gainage dans `catalogue.ts` | S |
| Consigne et lien « voir le geste » par exercice (`tip`, `q`) | `programmes.js:8-44`, `seances-fiche.js:35` | **absente** : l'écran n'affiche que séries × fourchette (`components/seance/AvantSeance.tsx:56`) | S |
| Notes de séance (sensations, douleurs, exo sauté) | `page.html:54-56`, `seance-etat.js:81` | **absente** : aucune colonne dans `db/schema/seance.ts:19-33` | table, écran, export, effacement | S |
| Terminer la séance | `seance-etat.js:86`, `page.html:56` | **déjà là** : `components/seance/PiedCarnet.tsx`, `Carnet.tsx:76`, `app/api/seance/terminer/route.ts` | aucun | – |
| Fiche de fin de séance | `seance-vue.js:64` (`ficheFin`) | **déjà là** : `components/seance/BilanFin.tsx` (records e1RM) | aucun | – |
| Choisir ou changer le programme | `seance-etat.js:31`, `seance-vue.js:25` | **autrement** : `app/(app)/seance/programme/page.tsx`, `lib/server/services/seance-ecriture.service.ts:39` | change le programme actif pour toujours, pas pour une séance | – |
| Saisir une séance sur un jour passé | `seance-etat.js:25` (`choisirJour`) | **absente** côté écran (non vérifié : le service reçoit un `debutA`, `lib/validation/seance.ts:15`) | S |
| Bande de la semaine (faite / en cours / manquée / prévue / repos) | `calculs.js:153,161`, `seance-semaine.js:11,88` | **absente** | M |
| Planning : programme par jour de semaine, réglé depuis la bande ou les Réglages | `seance-etat.js:95`, `seance-semaine.js:26`, `reglages-vue.js:75` | **absente** : un seul programme actif par compte, `db/schema/seance.ts:10-16` | dépend de la décision sur la cible du jour (§ 5) | M |
| Supprimer une séance entière, annulable | `seance-etat.js:101` | **absente** : seules `serie/supprimer` et `terminer` existent dans `app/api/seance/` | S |
| Séances et écritures hors ligne | `donnees.js:41-69` | **déjà là** pour les séances : `lib/offline/constants.ts:10`, `lib/offline/queue.ts:39` ; repas hors ligne : non vérifié | – |
| Bande d'état du jour (séance + kcal restantes) | `coquille.js:20,37` | **autrement** : page Aujourd'hui, `app/(app)/page.tsx:43-53` | – |
| Vue d'ouverture (séance si prévue, sinon nutrition) | `calculs.js:181` | **autrement** : l'accueil est toujours Aujourd'hui, `app/(app)/page.tsx:20` | S |

## 2. Vue Nutrition

| Fonction | Carnet | HaltèrEgo | Écart | Taille |
|---|---|---|---|---|
| Objectif du jour : base kcal et protéines réglées à la main | `calculs-nutrition.js:27`, `reglages-vue.js:4,19` | **autrement** : cible calculée du profil (rythme, plafonds, dépense mesurée), `lib/nutrition/cibles.ts:51`, `lib/server/services/cibles.service.ts:7` ; aucune saisie directe de kcal | HaltèrEgo refuse la cible tapée : exclusion à trancher | M |
| Bonus des jours de séance (ajouté à l'objectif du jour de séance, fait ou prévu) | `calculs-nutrition.js:22-32` ; défaut 200 dans `donnees.js:8` | **absente** : la cible ne varie pas selon la séance (`lib/server/services/profil.service.ts:33-38`) | le bonus est de 200 par défaut dans le code, pas 300 ; la valeur réglée réelle est dans la base du carnet, non lue | S, M si planning |
| Reste du jour (kcal et protéines), totaux | `calculs-nutrition.js:34`, `nutrition-jour.js:13` | **déjà là** : `components/journal/ResteDuJour.tsx` (`app/(app)/page.tsx:44`), `components/repas/TotauxJour.tsx` | HaltèrEgo ajoute glucides et lipides | – |
| Calcul déplié (formule et chiffres) | `nutrition-jour.js:4`, `reglages-vue.js:66` | **déjà là** : `lib/nutrition/cibles.ts:68-77` (étapes), `components/signature/CalculDeplie.tsx` | aucun | – |
| Maintenance estimée (Mifflin × 1,45) | `calculs-nutrition.js:41`, `reglages-vue.js:55` | **déjà là** (plus riche) : `lib/nutrition/metabolisme.ts`, facteurs d'activité `core/constants.ts:30`, Cunningham si masse grasse | facteur 1,45 fixe au carnet ; cinq niveaux ici | – |
| Repas libre : nom, kcal, protéines, créneau, sans aliment ni quantité | `nutrition-etat.js:20,29` | **autrement** : une ligne = un aliment dosé en grammes, `lib/validation/journal.ts:14`, `db/schema/journal.ts:52-67` ; le libre passe par « aliment perso » `lib/server/services/aliments.service.ts:72` | saisir « 600 kcal, 35 g » en un geste n'existe pas ; macros obligatoires pour 100 g | M |
| Créneaux Petit-déj / Midi / Collation / Soir | `calculs-nutrition.js:92,100` | **déjà là** : `db/schema/enums.ts:16` (matin, midi, collation, soir) ; créneau proposé selon l'heure : non vérifié | S |
| Modifier un repas (nom, kcal, protéines, créneau) ; supprimer annulable | `nutrition-etat.js:33,39` | **autrement** : on change la quantité ou on supprime, `lib/server/services/journal-ecriture.service.ts:51,57` ; annulation non vérifiée | – | S |
| Repas récents (ajout rapide) et favoris | `calculs-nutrition.js:71`, `nutrition-ajout.js:4` | **déjà là** : `components/repas/Recherche.tsx:67-68` | aucun | – |
| Copier hier | `nutrition-etat.js:46`, `calculs-nutrition.js:150` | **déjà là** (jour entier ou un repas) : `components/repas/JournalRepas.tsx:55`, `BlocRepas.tsx:67`, `journal-ecriture.service.ts:64` | aucun | – |
| Naviguer sur un autre jour | `nutrition-vue.js:6` | **déjà là** : `components/repas/NavJour.tsx:17-26` | aucun | – |
| Sept derniers jours avec moyennes | `calculs-nutrition.js:119,125`, `nutrition-vue.js:51` | **absente** comme vue ; le bilan du dimanche agrège autrement (`lib/server/services/bilan.service.ts:31-50`) | S |
| Historique des jours par mois (replié) | `calculs-nutrition.js:132`, `nutrition-vue.js:82` | **absente** : `lib/server/services/journal.service.ts` n'expose que `getJournee` (`:77`) et `getResumeDuJour` (`:114`) | S |
| Stock d'aliments : produits, quantité en stock, catégories, recherche, retrait annulable | `nutrition-stock.js:99,121`, `calculs-nutrition.js:168`, `nutrition-etat.js:52-76` | **absente** : aucune table, aucun mot « stock » dans `app/`, `lib/`, `components/`, `db/` | table, écrans, export, effacement | L |
| Du stock au repas (grammes ou unités → kcal, protéines) | `nutrition-etat.js:78`, `calculs-nutrition.js:85,158` | **autrement** : dosage en grammes d'un aliment, `components/repas/AjoutAliment.tsx:24` ; unités (œufs…) : absentes (`quantiteG` seul) | M |
| Repère du coach sur le poids (monter 200 / baisser 150 kcal) | `calculs-nutrition.js:49-56` | **autrement** : bilan du dimanche et dépense mesurée, `lib/server/services/bilan.service.ts:42`, `lib/nutrition/depense.ts` | plus fin | – |

## 3. Vue Suivi

| Fonction | Carnet | HaltèrEgo | Écart | Taille |
|---|---|---|---|---|
| Bilan de la semaine : séances faites contre prévues, séries | `calculs-suivi.js:32` | **absente** : `components/bilan/EntrainementSemaine.tsx:7` ne montre que plateaux et semaine allégée | dépend du planning | M |
| Séries par muscle contre le repère 10 à 20 | `calculs-suivi.js:6,18` | **absente** : `lib/training/volume.ts:14,26` calcule le volume du *programme*, pas des séances faites (usage à l'écran : non vérifié) ; pas d'« avant-bras », ischios et fessiers séparés (`lib/training/types.ts:6-16`) | M |
| Progression par exercice : force max estimée, record, écart | `calculs-suivi.js:41,48`, `suivi-progression.js:47` | **autrement** : e1RM calculé (`lib/training/e1rm.ts`), records visibles seulement en fin de séance (`BilanFin.tsx`) et dans le détail `app/(app)/seance/[id]/page.tsx` ; aucun écran par exercice | M |
| Semaines passées : séances et tonnage | `calculs-suivi.js:69`, `suivi-progression.js:97` | **absente** | S |
| Nutrition de la semaine | `suivi-progression.js:113` | **autrement** : `components/bilan/BilanSemaine.tsx` | – |
| Historique des séances (par mois, ligne compacte) | `calculs-suivi.js:82`, `suivi-vue.js:40,59` | **déjà là** : `app/(app)/seance/historique/page.tsx:23-38` (liste plate paginée, `seance.service.ts:126`, pas de regroupement par mois) | S |
| Détail d'une séance passée | `suivi-vue.js:5` | **déjà là** : `app/(app)/seance/[id]/page.tsx`, `seance.service.ts:148` | – |
| Durée et tonnage de séance | `calculs-suivi.js:12`, `calculs.js:140` | **déjà là** : `seance.service.ts:133`, `historique/page.tsx:33` | – |
| Saisir une pesée ; courbe avec moyenne glissante 7 jours | `suivi-semaine.js:9,55,90`, `calculs-suivi.js:96` | **déjà là** : `components/journal/PeseeDuMatin.tsx:18`, `components/bilan/CourbePoids.tsx`, `journal-ecriture.service.ts:99` ; pesée d'un jour passé par l'écran : non vérifié | – |
| Tendance du poids 7 jours contre 7 jours précédents | `calculs-nutrition.js:56` | **autrement** : moyenne exponentielle, `lib/nutrition/tendance.ts` | – |

## 4. Vue Repères (Études, Séances à proposer)

| Fonction | Carnet | HaltèrEgo | Écart | Taille |
|---|---|---|---|---|
| Dossier d'études : 9 sections (surplus, protéines, volume, fréquence, échec, charge, tempo, repos, supersets), niveau de preuve, tableaux, sources | `reperes-etudes-donnees.js:29-87`, `reperes-etudes-donnees-2.js:4-49`, `reperes-etudes.js:149` | **absente** comme page ; les sources ne vivent que dans des commentaires et une ligne de calcul (`EntrainementSemaine.tsx:31`, `lib/training/programmes.ts:3-5`) | contenu fixe à porter, plus un écran | M |
| Règle de la fourchette « 8-12 reps » | `reperes-etudes-donnees.js:16`, `calculs-seances.js:6` | **absente** | S |
| Ancres `#reperes`, `#regle`, `#seances` | `CONVENTIONS.md:34`, `routeur.js:11` | **absente** | S |
| Séances à proposer à quelqu'un : liste (titre, pour qui, durée, blocs, questions, règles, à éviter), tri, recherche | `calculs-seances.js:37,61,66`, `seances-vue.js:46,81,100` | **absente** : aucune table `seances_externes` | L |
| Copier le texte de la fiche | `calculs-seances.js:82`, `seances-vue.js:16` | **absente** | S |
| Télécharger la fiche en PDF avec liens | `seances-pdf.js:76,103`, `CONVENTIONS.md:36-39` | **absente** | M |
| Lien de recherche vidéo par exercice | `calculs-seances.js:25` | **absente** | S |

## 5. Vue Réglages

| Fonction | Carnet | HaltèrEgo | Écart | Taille |
|---|---|---|---|---|
| Objectifs : kcal, protéines, bonus, séances par semaine | `reglages-vue.js:4-7,12` | **absente** (cible calculée, voir § 2) ; « séances par semaine » : `Programme.seancesParSemaine` (`lib/training/types.ts:47`), pas un réglage ; où le carnet lit `sessions` : non vérifié | M |
| Mensurations : poids, taille, âge, tour de bras | `reglages-vue.js:6` | **autrement** : `db/schema/profil.ts:9-23` (sexe, naissance, taille, poids, masse grasse, activité, objectif, rythme) ; **tour de bras absent** | S |
| Cibles dépliées (maintenance, surplus, g/kg) | `reglages-vue.js:55-73` | **déjà là** : `components/profil/ApercuCibles.tsx` | – |
| Planning de la semaine | `reglages-vue.js:75-84` | **absente** | voir § 1 |
| État de synchronisation | `reglages-vue.js:86-100` | **autrement** : `components/pwa/OfflineSync.tsx`, `lib/offline/statut.ts` (contenu non vérifié) | – |
| « Copier l'export » (JSON dans le presse-papiers) | `reglages-vue.js:102,114`, `donnees.js:121` | **autrement** : export RGPD JSON et CSV, `app/api/export/[format]/route.ts`, `lib/server/services/export.service.ts:122` ; pas de copie presse-papiers ; **aucun import** (`app/api/` : auth, export, health, seance) | M |
| Programmes personnels (collection `programmes` : nom, ordre, exercices avec variantes et supersets) | `calculs.js:27`, `programmes.js:6-45` | **absente** : trois programmes figés dans le code, `lib/training/programmes.ts:14` (`full-body-3`, `haut-bas-4`, `ppl-6`) ; la base ne garde que l'id du programme actif (`db/schema/seance.ts:10`) ; aucun éditeur au carnet non plus, la collection est écrite par un autre auteur (`CONVENTIONS.md:43-46`) | L |

Total : 65 lignes de fonction dans les cinq tableaux des § 1 à 5 (85 lignes de tableau, moins 12 d'en-tête et de séparateur, moins les 8 collections du § 6).

## 6. Modèle de données

Export du carnet : un objet `{logs, plan, meals, stock, settings, weights, programmes, seances_externes}` sans numéro de version (`donnees.js:121-124`). Les collections sont lues par `donnees.js:4-5`.

| Collection carnet | Champs | Table HaltèrEgo | Conversion et manques à l'import |
|---|---|---|---|
| `logs` (id `<jour>_<clé de programme>`, `seance-etat.js:11,19`) | `date`, `session`, `start`, `end`, `done`, `notes`, `swap{idExo:bool}`, `sets{idExo:[{kg, reps, done}]}` | `seance` (`db/schema/seance.ts:19`) + `serie` (`:36`) | `date`+`start` → `debutA` ; `end` → `finA` ; chaque série `done` → une ligne `serie` (`numero` = rang+1, `position` = rang de l'exercice, `chargeKg` ← `kg`) ; `faiteA` n'existe pas au carnet (une seule heure par séance) : à approximer. `id` uuid à produire de façon rejouable (le carnet n'a pas d'uuid). **Sans table d'accueil** : `notes`, `swap`. **Bloquant** : `session` (`dospecs`, `jambes`, `bras`) ne correspond à aucun `programmeId`/`jourId` (la validation refuse, `lib/validation/seance.ts:13-17`) ; les identifiants d'exercice du carnet (`dc`, `di`, `tv`…) ne sont pas ceux du catalogue (`lib/training/catalogue.ts:8-51`) et plusieurs n'ont pas d'équivalent (adducteur, abducteur, curl concentré, curl poignets, pec deck, tractions assistées, dips sur banc, gobelet, échauffement, cardio, gainage) ; les séries à cocher n'ont ni charge ni reps |
| `plan/main` | `days{0-6: clé de programme}` | aucune (`programme_actif` = 1 ligne, `seance.ts:10`) | aucune table d'accueil |
| `meals` (id `m<ts>`) | `date`, `name`, `kcal`, `prot`, `slot`, `ts` | `ligne_repas` (`db/schema/journal.ts:52`) | `date` → `jour` ; `slot` → `repas` (Petit-déj → `matin`, Midi, Collation, Soir ; un créneau inconnu écrit par un autre auteur n'a pas de valeur, `enums.ts:16`) ; `name` → `nom` ; `ts` → `createdAt`. **Sans équivalent** : `source`, `ref` obligatoires (il faudrait un aliment perso par repas), `quantiteG` obligatoire, `kcal/proteines/glucides/lipides` exprimés pour 100 g et obligatoires : le carnet donne des kcal et protéines *absolus* et jamais glucides ni lipides ; les mettre à 0 fausserait les macros |
| `stock` (id `s<ts>`) | `name`, `qty` (texte libre), `cat`, `kcal?`, `prot?`, `unit?` | aucune | aucune table d'accueil (`aliment_perso`, `journal.ts:21`, n'a ni quantité en stock ni catégorie ni unité) |
| `settings/main` | `kcal`, `prot`, `bonus`, `sessions`, `weight`, `height`, `age`, `arm` | `profil` (`db/schema/profil.ts:9`) | `weight` → `poidsKg`, `height` → `tailleCm`. `age` → `naissance` (date) : approximation seulement. `sexe`, `activite`, `objectif` obligatoires et absents du carnet : à demander. **Sans table d'accueil** : `kcal`, `prot` (cibles manuelles), `bonus`, `sessions`, `arm` |
| `weights` (id `w<date>`) | `date`, `kg`, `ts` | `pesee` (`journal.ts:85`) | 1 pour 1 : `date` → `jour`, `kg` → `poidsKg`, `ts` → `createdAt`/`updatedAt` ; une pesée par jour des deux côtés |
| `programmes` (id = clé) | `name`, `ordre`, `ex[]` : `{z}` zone ou `{id, n, g, s, lo, hi, kg, rest, q, tip, chk, sub, ss, unit, alt{…}}` | aucune (code : `lib/training/programmes.ts:14`, types `lib/training/types.ts:30-49`) | aucune table d'accueil. `kg` (charge de départ), `rest`, `tip`, `q`, `ss`, `alt`, `chk`, `unit`, `z` n'ont pas de champ dans `Creneau` |
| `seances_externes` | `titre`, `pour`, `duree`, `chapeau`, `note`, `creeA`, `regles[]`, `eviter[]`, `questions[{q, r}]`, `blocs[{nom, ex[{n, series, repos, travaille, geste, q}]}]` (seuls `titre`, `blocs`, `ex[].n` sûrs, `calculs-seances.js:1-2`) | aucune | aucune table d'accueil |

Tables HaltèrEgo sans pendant au carnet : `bilan`, `favori`, `aliment_off`, `recherche_off`, compte, passkeys, consentements.
Chaque nouvelle table devra entrer dans `lib/server/services/export.service.ts` et `lib/server/repositories/erasure.repo.ts` (règle de la carte projet).

## 7. Ce qu'HaltèrEgo fait et que le carnet ne fait pas

- Compte, passkeys, consentements, export, effacement RGPD (`app/(app)/settings/privacy/`).
- Cible calculée (rythme, plafonds de sécurité, avertissements), macros glucides et lipides (`lib/nutrition/cibles.ts`, `macros.ts`).
- Bilan du dimanche : dépense mesurée, nouvelle cible figée, historique (`db/schema/bilan.ts`, `bilan.service.ts`).
- Base d'aliments CIQUAL et Open Food Facts, favoris, aliments perso (`lib/foods/`).
- Progression automatique, détection de plateau, séance et semaine allégées, records e1RM (`lib/training/`).
- Écran allumé pendant la séance (`Carnet.tsx:29`), durée de séance estimée (`plan.ts:87`).
- Catalogue de 44 exercices et trois programmes prêts à l'emploi.
- Rappel de pesée par notification (dormant, `lib/server/push/`).

## 8. Manques à combler, par ordre

Premier critère : ce qui empêche d'abandonner le carnet un jour de séance ou de repas, puis ce qui bloque l'import.

1. **Programmes personnels** (L) : sans eux, ni les séances du carnet ni l'import ne trouvent d'accueil (`seance.programmeId`). Écart « programmes personnels avec variantes et supersets » : **confirmé**.
2. **Variantes, supersets, cases à cocher, zones** (M), consigne et lien du geste (S), exercices à durée (S) : le contenu même des trois programmes de Killian. **Confirmé** pour variantes et supersets.
3. **Cible calorique réglée à la main et bonus des jours de séance** (M) : **confirmé** (aucune saisie de kcal, cible indépendante de la séance). Nuance : le bonus par défaut est de 200 dans `donnees.js:8`, non 300 ; la valeur réellement réglée n'est pas dans le code. Demande qui s'oppose au principe d'HaltèrEgo « cible calculée » : voir questions.
4. **Planning par jour de semaine et bande de la semaine** (M) : sans lui, le bonus « séance prévue » et le bilan de semaine n'ont pas de base.
5. **Saisie de repas libre** (kcal et protéines sans aliment) (M) et **stock d'aliments** (L) : écart « stock » **confirmé**.
6. **Notes de séance** (S), suppression d'une séance (S), séance d'un jour passé (S).
7. **Suivi** : séries par muscle (M), progression par exercice (M), semaines passées (S), sept jours et historique mensuel de nutrition (S).
8. **Import unique** (L) : après 1 à 3, sinon séances et repas ne s'importent pas fidèlement (§ 6).
9. **Séances à proposer** : liste, copie, PDF (L au total) : écart « séances à proposer avec PDF » **confirmé**.
10. **Dossier d'études** (M) : **confirmé**.
11. Tour de bras (S), copie de l'export au presse-papiers (S).

Infirmé : le bonus de +300 kcal (le code dit 200 par défaut). Rien d'autre des cinq écarts pressentis n'est infirmé.

## 9. Hypothèses non vérifiées et questions ouvertes

- Valeur réelle du bonus, de `sessions`, nature exacte des données dans la base du carnet : non lues (données personnelles).
- Où le carnet lit le réglage `sessions` : non vérifié.
- Affichage du rappel « dernière fois », créneau par défaut selon l'heure, annulation d'une suppression de repas, pesée d'un jour passé, repas hors ligne, contenu de `OfflineSync` : non vérifiés côté HaltèrEgo.
- Comportement détaillé des corps de `seance-exercice.js`, `seance-semaine.js`, `suivi-*.js`, `seances-*.js` : seules les signatures ont été lues.
- Les tailles S/M/L sont mon estimation d'usage, à passer à l'architecte avant toute promesse (nouvelles tables, modèle de programme).
- Deux demandes qui s'excluent : « HaltèrEgo doit faire tout ce que fait le carnet » (cible tapée) et le principe d'HaltèrEgo « chaque chiffre sort d'une formule » (carte projet). À trancher par Killian.
- Données personnelles : l'import fait entrer des données de santé issues du carnet dans la base HaltèrEgo ; décision et consentement à confirmer avec Killian.
