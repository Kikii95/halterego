# Changelog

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
