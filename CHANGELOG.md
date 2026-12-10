# Changelog

## Non publié — 11/12/2026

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

## Non publié — 10/12/2026 (soir)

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
