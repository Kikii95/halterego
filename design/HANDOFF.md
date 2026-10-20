# Handoff — HaltèrEgo

Référence : [`docs/direction-artistique.md`](../docs/direction-artistique.md), retouche 1 « l'instrument », validée par
Killian le 20/10/2026 (« c'est une DA que j'aime »). Tokens et composants : `app/styles/tokens.css`,
`app/styles/cadre.css`, `app/styles/composants.css`, `components/signature/`. Maquettes codées : `/vitrine` (séance)
et `/vitrine/jour` (aujourd'hui), absentes en prod.

**Fidélité visée** : exacte pour les tokens, polices et composants signature ; mise en page fidèle aux maquettes
codées, en unités fluides (zéro px de mise en page).

## Valeurs

| Rôle | Valeur |
| --- | --- |
| Échelle racine | `html { font-size: clamp(1rem, 0.42vw + 0.86rem, 1.625rem) }` |
| Contenu | `min(100%, 110rem)` centré, gouttière `clamp(1rem, 3vw, 3rem)` |
| Rayons | carte 0,75 rem · bouton 0,5 rem · petit 0,375 rem |
| Surfaces | `.surface` : fond `--surface` + lustre, filet 1 px `--filet`, `--ombre-relief` ; `data-lueur` pour la lueur au pointeur |
| Cibles | ≥ 3,5 rem pour les actions de séance, ≥ 2,75 rem ailleurs |
| Grands chiffres | `.charge-geante` `clamp(3.5rem, 14vw, 6.5rem)`, Hanken Grotesk 250, chiffres tabulaires |
| Anneau de repos | `min(72vw, 36dvh, 22rem)` sur mobile, `min(100%, 52dvh, 30rem)` dès 64 em |
| Lueur du signal | `--lueur` (α 0,6 / 0,2), jamais sur du texte courant |
| Contrastes | texte 17:1 · texte-2 7,6:1 · texte-3 5,3:1 · signal 14:1 |

Typo par rôle : titres `.titre-ecran` ; étiquettes `.libelle` (Geist Mono capitales) ; valeurs alignées `.chiffre` ;
unités `.unite`.

## Écrans

### Séance — repos (codé : `/vitrine`)
But : voir en un regard le temps restant et quoi charger ensuite. Titre de l'exercice + « Exo 1 sur 5 » ; anneau de
repos (légende « Repos · série 3 ») ; surface « Prochaine série » : `82,5 kg × 8`, plan de charge, « Par côté 25 · 5 ·
1,25 kg » ; liste des séries (ligne + point) ; actions « +30 s » (contour) et « Passer le repos » (inverse).
Bureau : anneau et actions à gauche, prochaine série et séries à droite. 10 dernières secondes : l'anneau respire,
`vibrate(30)` à 0.

### Séance — série en cours (P3)
Ligne de série en cours (charge et reps préremplies, ±2,5 kg, ±1, « Valider la série » en bouton inverse) ; à la
validation le point s'allume, puis le repos démarre (arc qui entre). Record d'e1RM : la ligne prend le filet de signal.

### Aujourd'hui (codé : `/vitrine/jour`)
Titre + date en étiquette ; calcul déplié des kcal restantes ; surface « Macros du jour » (jauges) ; surface « Séance
du jour » (nom, durée, « Commencer ») ; pesée du matin facultative, un seul champ.

### Repas (P4)
Recherche en tête ; favoris et « copier hier » en boutons à contour pleine largeur ; liste du jour par repas, lignes
`nom — g — kcal` en `.chiffre` ; jauges en pied.

### Bilan (P5)
Courbe de pesée (tendance en trait `--texte`, points bruts en `--texte-3`, dernière valeur au signal) ; « Dépense
mesurée » et « Nouvelle cible » en calculs dépliés.

## Animations

| Quoi | Propriété | Durée | Courbe |
| --- | --- | --- | --- |
| Arc de repos | `stroke-dashoffset` | 1 s par tic ; entrée 0,9 s | linéaire ; `cubic-bezier(.6,0,.2,1)` |
| Pré-décompte | `opacity` 1 → 0,45 | 1 s, boucle | `steps(2, jump-none)` |
| Cascade d'arrivée | `transform`, `opacity` | 420 ms, décalage 55 ms | `cubic-bezier(.2,.9,.3,1)` |
| Point validé | `transform`, lueur | 600 ms | idem |
| Calcul gravé | `clip-path` | 220 ms, décalage 60 ms | `ease-out` |
| Jauges | `scaleX` | 500 ms, décalage 80 ms | `cubic-bezier(.2,.9,.3,1)` |
| Disques enfilés | `translateX(±1.5rem)`, `opacity` | 340 ms, décalage 50 ms | idem |
| Lueur au pointeur | `opacity` du dégradé | 300 ms | `ease` |

Tout coupé sous `prefers-reduced-motion`.

## Placeholders

Données d'exemple des maquettes (`app/vitrine/donnees.ts`). Les écrans réels se codent dans leurs phases (P2 à P5)
à partir de ce document.
