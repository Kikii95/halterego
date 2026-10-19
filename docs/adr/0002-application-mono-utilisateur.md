# ADR-0002 — Application mono-utilisateur

Date : 20/10/2026 · Statut : accepté (choix de Killian)

## Contexte

Ouvrir l'appli à d'autres ferait des poids et repas saisis des données de santé de tiers : analyse
d'impact, sous-traitants, et une zone grise sur l'hébergement de données de santé (HDS). Pour soi seul,
l'exemption domestique du RGPD s'applique très probablement.

## Décision

Un seul compte, celui du propriétaire. Pas d'inscription publique ni de « mot de passe oublié » par email.
Le compte est créé avec l'**empreinte** (sha256) d'un jeton de première connexion ; le lien
`/premiere-connexion/<jeton>` sert une fois, 7 jours, et pose le mot de passe. Face ID s'ajoute ensuite.

- Prod : `pnpm owner:setup` range le lien dans `~/.config/halterego/premier-lien` (600) et affiche
  l'empreinte, posée en `OWNER_SETUP_HASH` avec `OWNER_EMAIL` ; le build de prod crée le compte (ADR-0003).
  Tant que le mot de passe n'est pas posé, une nouvelle empreinte renouvelle le lien.
- Local : `pnpm account:invite`.

Le schéma garde `account_id` partout : une ouverture future reste possible, après avis juridique.

## Conséquences

- Mot de passe perdu : se connecter par passkey, ou réinitialiser le compte (pas de récupération par email).
- Le jeton ne passe jamais par Vercel, les journaux ni le terminal.
