# ADR-0003 — Migrations appliquées par le build de production

Date : 20/10/2026 · Statut : accepté (même choix que motjuste, son ADR 0004)

## Contexte

Les variables Neon posées par l'intégration Vercel sont « Sensitive » : `vercel env pull` n'en rend que
les noms. Migrer depuis le poste obligerait à recopier l'adresse de la base à la main.

## Décision

`vercel-build` lance `scripts/migrate-deploy.mjs` avant `next build`, **en production seulement** :
refus de toute migration destructive (`scripts/migrations-additives.mjs`, aussi joué par les tests),
application des migrations en attente, puis création du compte propriétaire (ADR-0002).

## Conséquences

- Aucun secret manipulé ; un déploiement de prod amène toujours la base au niveau du code.
- Pas de `pg_dump` avant migration : le filet est le PITR de Neon, d'où la règle additive stricte.
- Une migration qui échoue fait échouer le build : la version en ligne reste la précédente.
