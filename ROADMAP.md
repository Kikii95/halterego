# Feuille de route

Plan complet et sources : https://claude.ai/artifact/WdU6kKSLtBEHgyf2CpD7qE

| Phase | Contenu | Fini quand |
|---|---|---|
| ✅ **P0 Fondation** (validée le 20/10) | Dépôt, socle sleep-tracker, compte unique, Neon UE, prod vide | La prod répond, connexion par Face ID, l'export RGPD sort un fichier |
| ✅ **P1 Direction artistique** (validée le 20/10) | `/da` complet, Design System, emblème et icônes | Handoff figé, aucun écran ne ressemble à Hevy ni à sleep-tracker |
| ✅ **P2 Moteur nutrition** (20/10) | `lib/nutrition` (Mifflin, Katch-McArdle, Cunningham), cibles, macros, onboarding | Cibles en moins d'une minute, chaque chiffre avec sa formule |
| 🟡 **P3 Séances** (codée le 21/10, à valider en salle) | Exercices FR, 3 programmes, carnet hors ligne, double progression, e1RM | Une séance notée en mode avion se synchronise sans perte |
| 🟡 **P4 Journal alimentaire** (codé le 21/10, à valider en vrai) | CIQUAL, Open Food Facts (serveur + cache), favoris, pesée | Une journée complète notée en moins de 2 minutes |
| 🟡 **P5 Bilan et boucle** (codée le 21/10 ; simulateur ✅, dogfood à faire) | Tendance EMA, dépense adaptative, bilan du dimanche, plateau, deload | Simulateur à ±50 kcal, dogfood sans friction bloquante |
| ✅ **P6 Relève du carnet** (livrée le 14/12, v0.5.0 ; essai d'une semaine par Killian à faire) | Parité de fonctions avec le carnet Artifact, connecteur MCP distant (21 outils), import unique du carnet | Une semaine complète tenue dans HaltèrEgo seul, conversation comprise |

Suite : mise en production de la 0.5.0, import réel du carnet, essai sur téléphone, bascule (le carnet Artifact est remplacé), puis P3 à P5 à valider en vrai (salle, journée, dimanche).

Après le MVP : scan de code-barres, import CSV Hevy / Strong, recettes, pont sommeil, records, poids Apple Santé.
