# Déploiement (Vercel + Neon)

Projet Vercel `datadawnsolutions-projects/halterego`, relié au dépôt `Kikii95/halterego` :
**un push sur `main` déploie la prod** (https://halterego.vercel.app). Le build de prod applique les
migrations et crée le compte du propriétaire (ADR-0003, ADR-0002).

## Mise en place (une fois, par Killian, dans le dashboard Vercel)

La création de la base ne passe pas par la ligne de commande (Neon l'exige dans le dashboard) et
`AUTH_SECRET` est un secret : jamais en CLI.

1. **Base** : projet halterego → Storage → Create Database → **Neon** → région **Frankfurt (eu-central-1)**,
   offre gratuite → connecter au projet (Production et Preview). L'intégration pose `DATABASE_URL` et
   `DATABASE_URL_UNPOOLED`.
2. **Secret de session** : Settings → Environment Variables → `AUTH_SECRET`, Production, Sensitive.
   Valeur : 32 octets aléatoires (`openssl rand -base64 32` dans ton propre terminal, pas via Claude).

Déjà posées en CLI (non secrètes) : `OWNER_EMAIL`, `OWNER_SETUP_HASH`.

## Première connexion

1. Le premier déploiement de prod crée le compte (journal du build : « compte du propriétaire créé »).
2. Ouvrir le lien rangé dans `~/.config/halterego/premier-lien` (valable 7 jours, usage unique), choisir le
   mot de passe, accepter le consentement.
3. Réglages → ajouter Face ID.

Lien expiré avant usage : `pnpm owner:setup`, remplacer `OWNER_SETUP_HASH` (`vercel env rm` puis
`vercel env add`, la valeur est une empreinte, pas un secret), redéployer.

## Vérifier

```bash
curl -s https://halterego.vercel.app/api/health    # {"ok":true,"service":"halterego"}
```

## Rappel de pesée (optionnel, dormant)

Poser `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` dans le dashboard
(`npx web-push generate-vapid-keys`). Le cron d'envoi arrive avec la phase 4.

## Porte

`pnpm verify` vert avant tout push sur `main` : build + lint 0 warning + typecheck + tests + scan des secrets.
