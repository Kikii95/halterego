# Backlog

## Décisions de Killian (20/10/2026)

- Pour lui seul (ADR-0002). Scan de code-barres après le MVP.
- Pesée : rappel du matin proposé, jamais obligatoire ; l'appli tolère les jours sans pesée.

## À faire

- [x] P1 : `/da` avant tout écran (le thème actuel est provisoire)
- [x] P2 : profil + moteur nutrition ; ajouter les nouvelles tables à l'export et à l'effacement
- [x] P3 : séances (catalogue, programmes, carnet hors ligne, progression, historique) ; tables à l'export et à l'effacement
- [ ] P3 : valider en salle, en mode avion, puis synchro (critère de fin de phase)
- [x] P4 : journal alimentaire (CIQUAL, Open Food Facts, aliments perso, récents, favoris, copier hier, pesée) ; tables à l'export et à l'effacement
- [ ] P4 : valider une vraie journée en moins de 2 minutes (critère de fin de phase ; essai simulé : 4 s et 11 touches avec « copier hier »)
- [ ] Scan du code-barres (Open Food Facts par code) : après le MVP
- [ ] Open Food Facts : surveiller le plafond de 10 recherches par minute (cache 7 jours par requête) si l'usage le frôle
- [ ] Mettre à jour CIQUAL à la prochaine édition Anses (`scripts/import-ciqual.py`)
- [ ] Remplacer un exercice dans une séance (machine prise, matériel absent), par muscle primaire
- [ ] Séries d'échauffement proposées (barre vide → 50 % → 75 %), hors volume
- [ ] Rappel de pesée du matin : clés VAPID + cron (dormant sans elles)
- [ ] Récupération du compte sans email : renouveler le lien même après la première connexion (décision à prendre)
