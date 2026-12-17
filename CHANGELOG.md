# Changelog

## 0.7.0 — 2026-12-17

Une version maison au poids du corps pour chaque journée du programme, et un 10e chapitre au dossier d'études.
Migration 0008 (additive : colonne `seance.maison`), appliquée par le build de production.

**Séance**
- Interrupteur « À la maison » avant la première série : la journée passe sur sa version maison (exercices et durée),
  hors ligne compris ; le lieu se fige à la première série et s'affiche pendant la séance.
- Une séance maison compte comme le jour du programme : semaine, planning et rattrapage restent justes.
- Progression séparée par lieu : une séance maison ne change jamais les charges de salle ; sans lest, le haut de la
  fourchette donne « maintien », et il n'y a pas de plateau à la maison.
- Retirer une version maison ne casse rien : restauration et séries en file restent acceptées, et une séance maison
  passée se relit sans créneaux prévus (tout « en plus »).

**Programme**
- Éditeur à deux onglets par journée, Salle et Maison, avec le volume prévu par muscle de chaque version.

**Connecteur**
- Nouvel outil `ecrire_version_maison` (22 outils) ; les lectures et l'export rendent le lieu de la séance.

**Repères**
- Chapitre 10 « Compléments alimentaires » : classement, types de protéines en poudre, conseils et 8 sources.

## 0.6.1 — 2026-12-14

« Modifier la séance » devient un rattrapage sur l'écran de séance lui-même. Aucune migration.

- Mêmes étapes, supersets, zones et consignes qu'en salle, avec les séries prévues ; une série oubliée est préremplie
  (charge et reps proposées) et se valide d'un toucher. Échauffement et cardio se cochent aussi.
- En plus, mis en avant (pointillé et étiquette « en plus ») : une série au-delà du prévu, un exercice hors programme.
- En salle, une série au-delà du prévu reste sur son exercice au lieu d'enchaîner, et s'affiche « en plus ».

## 0.6.0 — 2026-12-14

Ce qui manquait après le premier vrai usage : corriger une séance passée et saisir toutes les macros à la main. Aucune migration.

**Séance**
- Une séance terminée se modifie : « Modifier la séance » sur son détail permet de corriger charge et répétitions, retirer
  la dernière série, ajouter une série ou un exercice prévu ce jour-là, corriger les notes ; le bilan suit.
- Une série ajoutée après coup reste dans la durée de la séance ; numéros continus ; double appui sans effet.
- L'historique a un lien « Ajouter une séance passée ».

**Nutrition**
- Le repas libre prend aussi glucides et lipides (facultatifs, décimales gardées) ; laissés vides, les totaux les comptent
  « au moins ». Le connecteur (`ajouter_repas_libre`) accepte les mêmes champs.
- L'accueil mène au réglage de la cible : « Régler ma cible » ou « Modifier ma cible ».

## 0.5.0 — 2026-12-14

HaltèrEgo relève le carnet « Carnet Muscu » : toutes ses fonctions sont là, un connecteur permet de piloter l'appli depuis
Claude, et l'export du carnet s'importe en une fois. Trois migrations additives, 0005 à 0007, passent au build de production.

**Séance et programmes**
- La séance du jour suit le planning de la semaine ; une bande de la semaine permet de choisir un autre jour, passé compris.
- Supersets, exercices en secondes, cases à cocher (échauffement), zones, consigne et lien du geste, repos réglé,
  variante « si le poste est pris », notes de séance.
- Une séance se supprime avec « Annuler » et se restaure.
- Programmes et exercices personnels : créer, modifier, supprimer, choisir celui qui est actif.
- Le planning se règle par jour de semaine, depuis la bande ou depuis le profil.

**Repas et stock**
- Repas libre (aliment hors base) à l'ajout et à la modification.
- La cible se règle à la main, avec un bonus les jours de séance ; un bilan validé ne l'écrase jamais et « revenir au calcul »
  la rend au calcul. Quand seules les protéines sont réglées, les kcal gardent leur formule affichée.
- Stock d'aliments par catégorie, recherche sans accents, retrait annulable, « en faire un repas ».

**Suivi**
- Séries faites par muscle, semaines passées, progression d'un exercice (courbe, records, formule d'Epley dépliée),
  repas sur sept jours et au mois, calculés sur les seuls jours saisis.

**Repères et études**
- Dossier d'études avec sources citées, et son écran (ancres `#reperes`, `#regle`, `#seances`, `#sources`) ; « Pour toi ».
- Séances à proposer : liste, recherche, fiche, copie du texte et version imprimable.

**Import du carnet**
- Écran d'import : dépôt du fichier, aperçu chiffré sans rien écrire, case « reprendre la cible du carnet », rapport de ce qui
  se perd. L'import se rejoue sans doublon ; il exige le consentement santé ; un fichier trop gros est refusé avant lecture.

**Connecteur Claude**
- 21 outils : 10 de lecture, 10 d'écriture (aucune suppression) et `ping`. Les écritures se rejouent sans doublon.
- Il faut le consentement « Connecteur Claude » et le consentement santé ; sans l'un des deux, l'accès est refusé.

**RGPD et sécurité**
- L'export et l'effacement couvrent les cinq nouvelles tables, les colonnes ajoutées au profil, les notes et le repas libre.
- Migrations : 0005 (valeur « libre » des aliments), 0006 (programmes et exercices personnels, planning, stock, séances à
  proposer, notes, cible à la main, repas libre), 0007 (consentement « Connecteur Claude »).

## Étapes de la 0.5.0 — 11/12/2026

P6, relève du carnet : socle serveur de la parité sur `feat/parite` (lots L01 à L10). Aucun écran encore.

- Modèle : programmes et exercices personnels, planning par jour de semaine, stock, séances à proposer, notes de séance,
  cible réglée à la main et bonus des jours de séance, repas libre (migrations additives 0005 et 0006).
- Séance : séance du jour d'après le planning, séance d'un autre jour ou d'un jour passé, notes, suppression annulable
  (`/api/seance/supprimer`, `/restaurer`, `/notes`) ; un exercice personnel est accepté partout.
- Nutrition : la cible réglée à la main prime sur le calcul, un bilan validé ne l'écrase jamais ; repas libre ; stock
  avec retrait annulable et « en faire un repas ». Un total dit quand glucides et lipides sont inconnus.
- Export et effacement couvrent les nouvelles tables ; un test casse si une future table est oubliée.
- Import du carnet, partie pure : lecture tolérante, correspondance des exercices écrite à la main (25 fusionnés,
  13 gardés à part), identifiants dérivés qui rendent l'import rejouable, rapport de ce qui se perd.
- Constantes découpées par domaine dans `core/constants/` ; délai des préparations de test porté à 60 s.

## Étapes de la 0.5.0 — 10/12/2026 (soir)

P6, relève du carnet : parité relevée, deux décisions d'architecture, première pierre du connecteur.

- Connecteur MCP distant pour Claude : route `/api/mcp` protégée par un jeton dont seule l'empreinte vit sur Vercel,
  un outil `ping` sans donnée, journal d'accès sans donnée de santé (ADR-0004). Fermée tant que l'empreinte n'est pas posée.
- `pnpm mcp:token` crée le jeton sur le poste et n'affiche que son empreinte.
- Preuve faite : `ping` répond dans claude.ai sur le web et dans l'appli Claude de l'iPhone.
- Tableau de parité avec le carnet (65 fonctions) et découpage en lots (`docs/parite/`).
- ADR-0005 (proposé) : programmes personnels, repas libre, cible réglée à la main, stock, import rejouable.

## Non publié — 10/12/2026

Hors appli : la page Artifact « Carnet Muscu » passe à la DA « l'instrument ». Source dans `design/carnet-muscu/`.

- Quatre vues (Séance, Nutrition, Suivi, Repères) et Réglages, assemblées en un seul fichier ; banc local de contrôle.
- Programmes et séances à proposer lus en base ; une séance s'exporte en PDF au format téléphone.
- Le dossier est exclu du lint de l'appli : il a ses propres contrôles.

## Non publié — 22/10/2026

DA v2 : « l'instrument » tenu sur les 24 écrans, de 390 px à la 4K (4 passes jugées, 7,5/10).

- Action due en tête (bilan à valider, « Appliquer »), action principale au pouce et visible en 4K, bouton principal blanc.
- Chrono de repos à pleine taille avec l'arc qui se consume ; cadran du jour à arcs légendés.
- Réglet sous les titres qui porte une mesure (kcal, séries) ; total du jour en tête des repas.
- Repas, bilan, profil, réglages et consentement repris aux tokens ; Face ID en premier à la connexion.
- Dates en JJ/MM/AAAA, espaces fines des milliers.

## 0.4.0 — 21/10/2026

Phase 5, bilan et boucle. La cible se recale chaque dimanche sur ce que tu manges et ce que pèse la tendance.

- Tendance du poids : moyenne mobile exponentielle des pesées (α = 0,1), jours manquants interpolés.
- Dépense mesurée : apports notés moins variation des réserves × 7 700 kcal/kg, droite des moindres carrés sur 2 à
  8 semaines ; pas de mesure sans assez de pesées ou de jours notés, et l'app dit pourquoi.
- Bilan du dimanche : courbe, dépense et nouvelle cible en calculs dépliés, le tout dit en clair ; validé, il fixe la
  cible des jours suivants (Aujourd'hui, Repas). Écart de dépense plafonné à ±200 kcal par bilan.
- Simulateur : 8 semaines de vie fictive bruitée, dépense retrouvée à ±50 kcal (médiane 21 kcal sur 200 tirages).
- Plateau : 3 séances sans gain de charge, de reps ni d'e1RM → séance allégée sur l'exercice (charge × 0,9).
- Semaine allégée sur signal (plateaux, fatigue déclarée, 10 semaines sans) : séries divisées par deux pendant 7 jours.
- Rappel sur Aujourd'hui quand le bilan de la semaine attend ; Bilan dans la navigation.
- Bilans dans l'export et l'effacement RGPD.

## 0.3.0 — 21/10/2026

Phase 4, journal alimentaire. Une journée type se recopie et se corrige en quelques touches.

- Table CIQUAL 2025 embarquée (3 322 aliments) et recherche tolérante aux accents, tes aliments en tête.
- Open Food Facts à la demande, appelé par le serveur seulement, réponses gardées 7 jours.
- Aliments perso (pour 100 g, énergie contrôlée contre les macros), récents avec leur dernière quantité, favoris.
- Quatre repas, repas proposé selon l'heure, « comme hier » par repas ou pour toute la journée, correction et retrait.
- Valeurs nutritionnelles figées à la saisie : une base mise à jour ne réécrit pas le passé.
- Aujourd'hui : kcal restantes avec leur calcul, jauges de macros, pesée du matin.
- Repas, favoris, aliments perso et pesées dans l'export et l'effacement RGPD.

Sources : Anses. 2025. Table de composition nutritionnelle des aliments Ciqual (Licence Ouverte) ·
Open Food Facts, base collaborative (ODbL).

## 0.2.0 — 21/10/2026

Phase 3, séances. Carnet hors ligne, trois programmes, double progression, e1RM.

- Catalogue de 44 exercices en français et 3 programmes (full body 3 j, haut/bas 4 j, PPL 6 j), tous à 10-20 séries
  par muscle et par semaine (`lib/training`).
- Double progression (Plotkin 2022) avec son calcul déplié, e1RM d'Epley et records, repos par type d'exercice.
- Carnet de séance : série au pouce, plan de charge, anneau de repos, correction, écran allumé ; chaque geste part dans
  la file hors ligne et se rejoue dans l'ordre, sans doublon (ids tirés par le téléphone).
- Reprise d'une séance en cours (serveur + file locale), historique, détail avec records, séance du jour sur Aujourd'hui.
- File hors ligne : une redirection n'est plus prise pour un succès, refus définitifs retirés, envoi sérialisé.
- Séances et séries dans l'export et l'effacement RGPD.

## 0.1.0 — 20/10/2026

Phase 1, direction artistique « l'instrument », validée par Killian.

- Noir neutre, un seul accent (signal) porté en lumière, Hanken Grotesk et Geist Mono (`docs/direction-artistique.md`).
- Composants signature : anneau de repos, plan de charge, point de série, calcul déplié, jauges de macros.
- Nouvel emblème et jeu d'icônes ; écrans existants restylés ; icônes maison à la place de lucide.
- Calcul des disques par côté (`lib/training/disques.ts`), testé.

## 0.0.1 — 20/10/2026

Phase 0, fondation. En prod sur https://halterego.vercel.app ; validée par Killian (première connexion,
Face ID, export RGPD).

- Socle repris de sleep-tracker : connexion mot de passe + passkey, consentement RGPD, export, effacement,
  file hors ligne, PWA, Quality Shield en lint, tests PGlite (ADR-0001).
- Compte unique créé par lien de première connexion, pas d'inscription publique (ADR-0002).
- Migrations jouées par le build de prod, refus des migrations destructives (ADR-0003).
