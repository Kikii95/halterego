# Changelog

## 0.0.1 — 20/10/2026

Phase 0, fondation. En prod sur https://halterego.vercel.app ; validée par Killian (première connexion,
Face ID, export RGPD).

- Socle repris de sleep-tracker : connexion mot de passe + passkey, consentement RGPD, export, effacement,
  file hors ligne, PWA, Quality Shield en lint, tests PGlite (ADR-0001).
- Compte unique créé par lien de première connexion, pas d'inscription publique (ADR-0002).
- Migrations jouées par le build de prod, refus des migrations destructives (ADR-0003).
