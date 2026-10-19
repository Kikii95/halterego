# ADR-0001 — Socle technique repris de sleep-tracker

Date : 20/10/2026 · Statut : accepté

## Contexte

sleep-tracker est en prod depuis juillet 2026 avec ce dont HaltèrEgo a besoin dès le premier jour :
connexion par mot de passe et passkey, consentement RGPD granulaire, export et effacement en cascade,
file d'écriture hors ligne, Quality Shield en lint, tests d'intégration PGlite.

## Décision

On copie ces briques (pas de dépendance partagée entre les deux dépôts) et on retire tout le domaine
sommeil. On ne reprend **rien de son identité visuelle** : HaltèrEgo aura la sienne via `/da` (phase 1).
La file hors ligne est généralisée (`{ endpoint, input }`, liste blanche de routes rejouables).
Le montage du compte et des migrations vient de motjuste (ADR-0002 et 0003).

## Conséquences

- Phase 0 en un jour au lieu de quatre.
- Un correctif de sécurité sur ces briques doit être reporté à la main dans les deux dépôts.
