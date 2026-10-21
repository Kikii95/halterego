# Changelog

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
