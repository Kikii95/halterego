# Handoff — HaltèrEgo

Référence : [`docs/direction-artistique.md`](../docs/direction-artistique.md) (principe, couleurs, interdits).
Tokens et composants : Design System https://claude.ai/artifact/CTEb4PH6dZN4k3fb5SCBCG, sources
`design/signature.css` et `design/outils/` (dessins SVG). Variantes : canevas https://claude.ai/artifact/VmsERrxM1C2F629YcJtX5g.

**Fidélité visée** : haute pour les couleurs, polices et composants signature (valeurs exactes des tokens) ;
mise en page fidèle à la variante retenue, en unités fluides (zéro px de mise en page, cf. DA § 2.1).

## Variante retenue : A — Le chrono d'abord (juge : 8/10)

B (6,5/10) reléguait le temps, information n° 1 du repos ; C (5/10) montrait des réglages inutiles pendant la
récupération. Corrections du juge, intégrées ci-dessous :
1. « +30 s » et « Passer » descendent en zone de pouce, au-dessus du rack de navigation, pleine largeur partagée,
   hauteur ≥ 3,5 rem.
2. La liste des séries faites devient la **bande de séries** de B : une pastille par série (faite, en cours, à venir),
   sans débordement.
3. En-tête compact (exercice sur une ligne, « exo 1 sur 5 » discret) ; « 82,5 kg × 8 » à l'échelle `charge-geante`.

## Valeurs

| Rôle | Valeur |
| --- | --- |
| Échelle racine | `html { font-size: clamp(1rem, 0.42vw + 0.86rem, 1.625rem) }` |
| Gouttière | `1rem` mobile, `clamp(1rem, 3vw, 3rem)` dès 48 em |
| Rayons | `--rayon-boitier` 0,375 rem · `--rayon-touche` 0,5 rem |
| Ombres | `--arete-usinee` (filet haut 1 px) partout ; `--vitre-creux` sur l'afficheur ; rien d'autre |
| Cibles | ≥ 3 rem en séance, ≥ 2,75 rem ailleurs |
| Afficheur de repos | `font-size: min(30vw, 22dvh)` sur mobile, chiffres SVG |
| Charge de la prochaine série | `charge-geante`, `clamp(4.5rem, 18vw, 9rem)` |
| Halo | alpha ≤ 0,35, flou ≤ 1,25 rem, jamais sur du texte |
| Contraste | craie 15,3:1 · craie-2 8,6:1 · craie-3 5:1 (boîtier) · led 5:1 (boîtier) |

Typo par rôle : titres d'écran `titre-ecran` ; chiffres `.chiffre` (Big Shoulders 800, tnum) ; texte `corps` ;
libellés `libelle` (Barlow Semi Condensed 600) ; formules `formule` ; sources `source`.

## Écrans (de haut en bas, mobile ; bureau en fin de section)

### Séance — repos (écran signature)
But : savoir en un regard à un mètre combien de temps il reste et quoi charger ensuite.
1. En-tête d'une ligne : exercice en `titre-ecran` réduit (1,75 rem), « exo 1 sur 5 » en `libelle`.
2. **Afficheur** plein large : temps restant ; légende « Repos avant la série 3 ».
3. Moletage.
4. « Ensuite » + `82,5 kg × 8` en `charge-geante` ; **Barre chargée** ; « Par côté : 25 + 5 + 1,25 ».
5. **Bande de séries** : 4 pastilles `boitier` (charge × reps + lampes) ; la prochaine cerclée de `craie-3`.
6. Barre d'action au pouce : « +30 s » et « Passer » (2 × `1fr`, 3,5 rem).
7. Rack de navigation.
États : 10 dernières secondes → afficheur ambre clignotant + `vibrate(30)` à 0 ; fin du repos → l'écran bascule sur
« série en cours ». Hors ligne : rien ne change (l'écriture est mise en file).
Bureau (≥ 64 em) : rack à gauche ; afficheur + barre à gauche (`1fr`), bande de séries en colonne à droite (`1fr`).

### Séance — série en cours
But : noter la série en 1 à 3 touches. **Ligne de série** en cours (charge et reps pré-remplies par la double
progression, ±2,5 kg, ±1, « Valider la série ») ; dessous, la bande de séries. Validation → **Lampes du juge**
(blanches à la cible, ambre sous la cible), puis le repos démarre avec l'auto-test de l'afficheur.
Record d'e1RM battu → nuage de magnésie.

### Aujourd'hui
But : le jour en un coup d'œil. Titre « Aujourd'hui » + date ; kcal restantes en `charge-geante` avec repère
« Calcul » ; **Rack du jour** (protéines, glucides, lipides) ; carte « Séance B · haut du corps » (bouton Commencer) ;
champ de pesée du matin facultatif (un seul champ, `kg`, sans reproche s'il est vide).

### Repas
But : noter un repas en moins de 30 s. Recherche en tête ; favoris et « copier hier » en boutons pleine largeur ;
liste du jour par repas, chaque ligne `nom — g — kcal` en chiffres tabulaires ; Rack du jour en pied.

### Bilan (dimanche)
But : comprendre pourquoi la cible change. **Courbe de pesée** (tendance en trait de craie) ; « Dépense mesurée »
et « Nouvelle cible » chacune avec son **Étiquette de calibrage** dépliée ; phrase d'explication en `corps`.
Bureau : courbe sur 2 colonnes, feuille de calcul sur 1.

### Connexion, première connexion, réglages, confidentialité, onboarding (existants, restylés en P1)
Fond `sol`, formulaire dans un `boitier`, titres `titre-ecran`, boutons principaux = `valider` (craie sur sol),
secondaires = `pas`. Champs : fond `vitre`, filet `arete`, focus anneau `ambre` 2 px. Mark : l'emblème retenu.

## Animations

| Quoi | Propriété | Durée | Courbe |
| --- | --- | --- | --- |
| Auto-test afficheur | `fill` 88:88 puis valeur | 440 ms | `steps(1, end)` |
| Tic des segments | `opacity` | 60 ms | `steps(2)` |
| Pré-décompte | `opacity` 1 → 0,35 | 1 s, boucle | `steps(2, jump-none)` |
| Lampes du juge | `opacity`, `scale(.85 → 1)` | 140 ms, décalage 70 ms | `cubic-bezier(.2,.9,.3,1)` |
| Disques enfilés | `translateX(±120%)`, `opacity` | 240 ms, décalage 50 ms | `cubic-bezier(.2,.9,.3,1.15)` |
| Nuage de magnésie | particules canvas | 700 ms | `ease-out` |
| Tendance | `stroke-dashoffset` | 900 ms | `cubic-bezier(.6,0,.2,1)` |
| Gravure de formule | `clip-path` | 160 ms, décalage 60 ms | `ease-out` |
| Rack du jour | `scaleX` | 500 ms, décalage 80 ms | `cubic-bezier(.2,.9,.3,1)` |
| Moletage sous le pouce | `background-image` | 90 ms | linéaire |

Tout coupé sous `prefers-reduced-motion`.

## Placeholders

Données d'exemple (80 kg × 10, 3 064 kcal, pesées de 21 jours) ; le nuage de magnésie n'est dessiné nulle part,
il est codé avec la séance (P3). Les écrans Séance, Repas et Bilan sont codés dans leurs phases (P2 à P5) à partir
de ce document ; P1 code le module de design et restyle les écrans existants.
