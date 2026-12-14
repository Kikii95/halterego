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
- [x] P6 : écarts du carnet confirmés et comblés : cible à la main et bonus, stock, programmes personnels avec variantes et
      supersets, séances à proposer avec PDF, dossier d'études
- [x] P6 : connecteur MCP distant : preuve du 10/12 (`ping` depuis l'iPhone), puis 10 outils de lecture et 10 d'écriture,
      consentement « Connecteur Claude » (ADR-0004, migration 0007)
- [x] P6 : lots L01 à L24 faits sur `feat/parite` (`docs/parite/lots.md`) : modèle et migrations 0005 à 0007, services,
      écrans, import, suivi, études, éditeur de programme
- [x] P6 : relecture serveur (72/100), relecture des écrans (78/100) : écarts corrigés, recette serveur verte (6 parcours)
- [x] P6 : rallonge du repos tranchée à 30 s (10/12)
- [x] P6 : test fragile `repositories-nutrition.test.ts` stabilisé ; mise à jour et suppression d'un programme ou
      d'un exercice personnel livrées (éditeur L22)
- [x] P6 : push de `feat/parite` sans risque pour la base : l'aperçu Vercel ne migre pas (`scripts/migrate-deploy.mjs:36`)
- [ ] P6, Killian : sur claude.ai, régler les 10 outils d'écriture du connecteur sur « Needs approval » (jamais « Always allow »)
- [ ] P6, Killian : donner le consentement « Connecteur Claude » dans l'appli (il faut aussi le consentement santé)
- [ ] P6, Killian : lancer l'import réel de l'export du carnet (aperçu, puis import), et relire le rapport
- [ ] P6, Killian : vérifier les correspondances d'exercices : `squat`, `dips`, `ois`, `dev`, `lcurl` (machine assise ou allongée)
- [ ] P6, Killian : essai sur téléphone d'une semaine tenue dans HaltèrEgo seul, conversation comprise (critère de fin de P6)
- [ ] P6, Killian : trancher la vue d'ouverture, séance ou nutrition
- [ ] P6 : journal du connecteur : ajouter le verdict du jeton (`absent` ou `refuse`) ; lire la région des fonctions Vercel
- [ ] P6 : écrans sans vitrine non audités (repas libre, réglage de cible, stock, bande de la semaine, planning, import) :
      audit visuel à faire sur le build
- [ ] P6, reliquats de l'audit visuel du 14/12 (non vérifiés corrigés ; la date reste un champ natif `type="date"`,
      `components/seance/ChoixDate.tsx:26`) : C3 case à cocher illisible, C4 barres fixes de l'éditeur à 390 px,
      C5 champ « Repos » trop étroit, C6 focus de « Quatre séances : le haut », C7 date au format US, C8 textes
      « (recommandé) » coupés, C9 bouton « Masquer » sous 44 px, N1 feuille d'impression blanche à valider
- [ ] P6, reliquats de la relecture du 14/12 : 40 fichiers serveur sur 125 relus, plusieurs services et dépôts non relus ;
      fonctions internes de `editeur-forme.ts`, `editeur-validation.ts`, `stock-ecran.ts` non mesurées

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
