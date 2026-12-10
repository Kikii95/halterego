# Backlog

## Décisions de Killian (20/10/2026)

- Pour lui seul (ADR-0002). Scan de code-barres après le MVP.
- Pesée : rappel du matin proposé, jamais obligatoire ; l'appli tolère les jours sans pesée.

## Décisions de Killian (10/12/2026)

- À terme, HaltèrEgo seul : le carnet « Carnet Muscu » (page Artifact, source `design/carnet-muscu/`) n'est qu'une étape.
- Pas de synchronisation dans les deux sens : une seule base, un connecteur MCP distant ajouté à claude.ai pour piloter
  l'appli depuis une conversation (téléphone compris), puis un import unique du carnet.
- Condition : HaltèrEgo a d'abord toutes les fonctions du carnet, qui est la référence d'usage (seul outil testé en vrai).

## À faire

- [x] P6 : tableau de parité carnet / HaltèrEgo : 65 fonctions classées (`docs/parite/parite.md`)
- [x] P6 : écarts pressentis confirmés : cible à la main et bonus des jours de séance, stock d'aliments, programmes
      personnels avec variantes et supersets, séances à proposer avec PDF, dossier d'études
- [x] P6 : connecteur MCP distant, lot de preuve : `/api/mcp` protégée par jeton, outil `ping` (ADR-0004)
- [ ] P6 : preuve sur le téléphone (Killian) : `pnpm mcp:token`, empreinte dans Vercel, connecteur dans claude.ai,
      `ping` depuis l'appli Claude 10 minutes plus tard, ligne de journal relevée (`docs/DEPLOYMENT.md`)
- [ ] P6 : parité utile, lots L01 à L18 (`docs/parite/lots.md`, ADR-0005), seulement après la preuve du téléphone
- [ ] P6 : relire la correspondance des exercices de l'import (Killian) : `lcurl`, `rowa`, `poul` incertains
- [ ] P6 : à trancher par Killian : rallonge du repos de 30 s (actuel) ou 15 s (carnet) ; vue d'ouverture séance ou nutrition
- [ ] P6 : consentement `claude_connector` et section de la politique avant le premier outil de données (ADR-0004 § 6)
- [ ] P6 : outils de lecture et d'écriture du connecteur sur l'existant (ADR-0004 § 4), après la preuve
- [ ] P6 : import unique de l'export du carnet (aperçu, puis import réel), puis bascule
- [ ] P6 : après la bascule, lots L19 à L24 (PDF des fiches, dossier d'études, suivi, éditeur de programme)

- [x] P1 : `/da` avant tout écran (le thème actuel est provisoire)
- [x] P2 : profil + moteur nutrition ; ajouter les nouvelles tables à l'export et à l'effacement
- [x] P3 : séances (catalogue, programmes, carnet hors ligne, progression, historique) ; tables à l'export et à l'effacement
- [ ] P3 : valider en salle, en mode avion, puis synchro (critère de fin de phase)
- [x] P4 : journal alimentaire (CIQUAL, Open Food Facts, aliments perso, récents, favoris, copier hier, pesée) ; tables à l'export et à l'effacement
- [ ] P4 : valider une vraie journée en moins de 2 minutes (critère de fin de phase ; essai simulé : 4 s et 11 touches avec « copier hier »)
- [x] P5 : bilan du dimanche (tendance EMA, dépense mesurée, nouvelle cible), plateau, séance et semaine allégées ; table à l'export et à l'effacement
- [ ] P5 : dogfood léger (critère de fin de phase), avec les tests en vrai de P3 et P4
- [ ] Bilan : régler le plafond de ±200 kcal par bilan et le seuil de 40 % après quelques semaines de vraies données
- [ ] Plateau : laisser régler le nombre de séances (3 par défaut) et le taux d'allègement (× 0,9)
- [ ] Scan du code-barres (Open Food Facts par code) : après le MVP
- [ ] Open Food Facts : surveiller le plafond de 10 recherches par minute (cache 7 jours par requête) si l'usage le frôle
- [ ] Mettre à jour CIQUAL à la prochaine édition Anses (`scripts/import-ciqual.py`)
- [ ] Remplacer un exercice dans une séance (machine prise, matériel absent), par muscle primaire
- [ ] Séries d'échauffement proposées (barre vide → 50 % → 75 %), hors volume
- [ ] Rappel de pesée du matin : clés VAPID + cron (dormant sans elles)
- [ ] Récupération du compte sans email : renouveler le lien même après la première connexion (décision à prendre)
