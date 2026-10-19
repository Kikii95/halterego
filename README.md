# HaltèrEgo

Coach perso musculation et calories, qui montre ses calculs. PWA privée, mono-utilisateur.

## Démarrer en local

```bash
pnpm install
cd ~/tools/docker && docker compose up -d   # Postgres partagé
pnpm db:create && pnpm db:migrate
pnpm account:invite                          # affiche le lien de première connexion local
pnpm dev
```

## Commandes

| Commande | Rôle |
|---|---|
| `pnpm verify` | build + lint 0 warning + typecheck + tests + scan des secrets |
| `pnpm db:generate` | nouvelle migration (additive uniquement) |
| `pnpm owner:setup` | prépare la première connexion en prod (voir `docs/DEPLOYMENT.md`) |

Décisions : `docs/adr/`. Feuille de route : `ROADMAP.md`.
