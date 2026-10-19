# Direction artistique

> Établie le 20/10/2026 à partir de trois analyses indépendantes de l'app (convergence ci-dessous) et de deux
> objets de salle : le chronomètre mural à segments LED et les disques calibrés de compétition (code IPF).
> Planche d'évolution, Design System et canevas : liens en fin de document.

## 0. Fiche cible

- **Ce qu'est l'app** (3 analyses sur 3) : un instrument de mesure personnel qui tient le carnet de salle, fait
  les calculs et les montre. Elle remplace le carnet taché de magnésie, le chrono du téléphone, le tableur de
  macros et la calculette. Ce n'est pas un coach qui motive.
- **Pour qui** : Killian seul, 21 ans, développeur, va à la salle.
- **Quand / où** (3 sur 3) :
  1. **Entre deux séries** (le moment roi) : sous-sol, néons ou pénombre, sans réseau, souffle court, mains
     moites, téléphone posé sur le banc à un mètre ; 60 à 180 s, 1 à 3 touches de pouce.
  2. **Repas** : d'une main, 10 à 30 s, à partir des favoris et de « copier hier ».
  3. **Pesée du matin** : à moitié réveillé, un seul champ, facultative, rien ne culpabilise.
  4. **Dimanche** : assis, 5 minutes, le seul moment dense (courbe, dépense mesurée, nouvelles cibles expliquées).
- **Ressenti** (3 sur 3) : la confiance calme de celui qui sait exactement où il en est, et pourquoi. Précision,
  effort, aucune euphorie de coach, aucun badge.
- **Registre** : grand public du quotidien (santé), mais lu comme un instrument de sport → **fond sombre**, contraste
  fort, une couleur = un sens. Sombre pour la salle (lecture à un mètre sous les néons, OLED, pas d'éblouissement).
  Un seul thème : le dimanche garde le même fond, il gagne seulement de la place pour le texte.
- **Affordances de l'origine à garder** : aucune (thème provisoire de la phase 0). On garde seulement les acquis
  techniques : cibles tactiles ≥ 44 px, encoches iOS (`pt-safe`, `pb-safe`), barre du bas au pouce.

## 1. Le principe : c'est le tableau d'affichage de la salle, pas une app de fitness

Dans une salle, l'information qui compte est affichée en grand, loin, sans décor : le chrono mural à segments
rouges que l'œil cherche pendant le repos, et les disques dont la couleur dit le poids avant même qu'on lise le
chiffre frappé. Rien n'y est mignon, rien n'y félicite. Tout y est calibré, à la seconde et au gramme.

Trois choses le caractérisent, et l'app doit les reprendre littéralement :

1. **Le chiffre est lisible à un mètre.** Un écran de séance = un chiffre principal, énorme. Le repos s'affiche
   sur un vrai afficheur à segments, segments éteints visibles comme sur le boîtier.
2. **La couleur est une donnée, pas un décor.** Les couleurs des disques ne servent qu'à dire un poids ; le rouge
   LED ne sert qu'à dire le temps. Tout le reste est en craie sur caoutchouc.
3. **Tout est calibré et le montre.** Un disque de compétition porte sa tolérance gravée ; chaque chiffre de
   l'app porte sa formule, dépliable, avec les valeurs substituées.

La règle de contrôle : **si un écran ressemble à Hevy, Strong ou MyFitnessPal (cartes blanches, anneaux,
graphiques en camembert, confettis), il est raté.** Ressembler à sleep-tracker est aussi un échec.

## 2. Structure de page

| Élément | Traitement |
| --- | --- |
| Fond | **Sol de salle** : caoutchouc noir mat chaud `--sol`, granulés EPDM très fins (motif SVG, 3 % d'opacité) |
| Panneau | **Boîtier** : `--boitier`, un filet clair de 1 px en haut (arête usinée), coins à 0,375 rem, jamais d'ombre floue |
| Titre d'écran | Big Shoulders en capitales serrées, comme le chiffre frappé d'un disque ; jamais centré |
| Chiffre principal | Afficheur à segments (temps) ou Big Shoulders géant (charge, kcal), aligné à gauche |
| Séparateur | **Moletage** : bande de losanges de 0,375 rem (motif de la barre olympique), jamais un trait gris |
| Navigation | Barre du bas = un **rack** : 4 emplacements, l'actif « chargé » d'un trait craie, pas de pastille de fond |
| Feuille de calcul | Lignes gravées : intitulé à gauche, valeur alignée à droite en chiffres tabulaires, formule dessous |

**Voix.** Celle d'un afficheur et d'un juge : court, au présent, à l'impératif doux, chiffré. « Repos 1:30 »,
« 82,5 kg × 8 », « Série validée », « Plateau sur 3 séances : on allège ». Le tutoiement de Killian. Jamais
« Bravo champion ! », jamais de point d'exclamation, jamais d'emoji. Les unités toujours écrites
(`kg`, `kcal`, `g`), virgule décimale française, espace fine avant l'unité.

### 2.1 Responsive : la même DA de 390 px à la 4K

Aucune valeur absolue de mise en page : `rem`/`em`/`ch`/`%`/`dvh`/`cqi`, `clamp()`, grilles en `fr`/`minmax()`.
Permis en px : filets et bordures de 1-2 px, ombres de relief de 1 px.

| Largeur | Ce que fait la page |
| --- | --- |
| Mobile 390-430 | Une colonne, rack en bas (pouce), chiffre principal sur ~40 % de la hauteur pendant la séance |
| PC HD 1366 | Rack passe à gauche en colonne ; séance = afficheur à gauche, carnet des séries à droite (`1fr 1fr`) |
| PC Full HD 1920 | Idem, bilan en 3 colonnes (courbe sur 2, feuille de calcul sur 1) |
| PC 2K 2560 | L'échelle fluide agrandit tout ; la grille garde ses proportions, aucun îlot |
| PC 4K 3840 | Idem, plafond de l'échelle atteint, contenus bornés à `min(100%, 120rem)` mais cadrés à gauche avec le rack |

- **Échelle fluide** : `html { font-size: clamp(1rem, 0.42vw + 0.86rem, 1.625rem) }`.
- **Réglages qui changent la mise en page** : aucun en v1 (pas de densité, pas de taille de police propre).
  La seule variante capturée à part est l'écran de séance **pendant un repos** (afficheur allumé).
- Ligne de série : sur mobile, charge et reps sur une ligne, RPE dessous ; dès 48 em, les trois sur une ligne.

## 3. Couleurs

### 3.1 Sémantique verrouillée

| Couleur | Sens | Origine dans le sujet |
| --- | --- | --- |
| Rouge LED `--led` | **le temps qui court** : repos, chrono, séance en cours. Rien d'autre | segments du chrono mural |
| Ambre `--ambre` | **attention, décision à prendre** : 10 dernières secondes, plateau, deload proposé, cible dépassée | voyant de pré-décompte des chronos d'intervalles |
| Craie `--craie` | **fait, acquis, validé** (lampe blanche d'arbitre) et le texte | magnésie, lampe « good lift » |
| Disques IPF `--disque-*` | **un poids**, uniquement sur un disque dessiné (barre chargée, sélecteur de charge) | code IPF : rouge 25, bleu 20, jaune 15, vert 10, blanc 5, noir 2,5, chrome 1,25 |

- Le rouge n'est **jamais** une erreur. Une erreur s'écrit en craie avec le mot et le pictogramme « lampe éteinte ».
- Les couleurs de disque ne sortent jamais d'un disque : pas de macro bleue, pas de bouton jaune.
- Les macros ne sont pas codées en couleur (voir composant « Rack du jour ») : elles sont codées par la **matière de
  la craie** (plein, hachures, pointillé) et toujours nommées.

### 3.2 Tokens

```css
:root {
  /* Sol et boîtier */
  --sol: #141312;           /* caoutchouc de sol, fond */
  --sol-granule: #2b2926;   /* granulés EPDM du motif */
  --boitier: #1d1c1a;       /* panneau, carte */
  --boitier-haut: #2a2926;  /* panneau survolé / actif */
  --arete: #3a3834;         /* filet supérieur usiné, bordures 1 px */
  --acier: #8d9096;         /* barre, moletage, pictos secondaires */
  --acier-clair: #c4c7cc;   /* reflet de l'acier */

  /* Craie */
  --craie: #ece9e1;         /* texte, validé (15,3:1 sur --sol) */
  --craie-2: #b4b0a7;       /* texte secondaire (8,6:1) */
  --craie-3: #8f8b83;       /* légendes, désactivé (5,5:1 sol, 5,0:1 boîtier) */

  /* Signal */
  --led: #ff4436;           /* segment allumé */
  --led-eteint: #ff44360f;  /* segment éteint (fantôme 6 %) */
  --led-halo: #ff443659;    /* halo, plafond alpha 0,35 */
  --ambre: #ffb21f;
  --ambre-halo: #ffb21f40;

  /* Disques IPF, uniquement sur un disque */
  --disque-25: #d42a2f;
  --disque-20: #1d5fc4;
  --disque-15: #f0c130;
  --disque-10: #2c9a4c;
  --disque-5: #e9e7e1;
  --disque-2-5: #26262a;
  --disque-1-25: #a8acb3;
}
```

Sombre seul, c'est la référence. **Plafonds** : halo LED et ambre alpha 0,35 maximum, flou 1,25 rem maximum, jamais
sur du texte courant ; bordures 1 px ; texte ≥ 4,5:1 (la plus faible, `--craie-3`, est à 5,0:1 sur boîtier et sert aux légendes ; `--led` à 5,0:1 sur boîtier).

### 3.3 Palette fermée

Aucune couleur choisie par l'utilisateur en v1.

## 4. Typographie

| Rôle | Police | Pourquoi celle-ci pour ce sujet |
| --- | --- | --- |
| Titres, charges, kcal | **Big Shoulders Display** (700-900) | condensée et massive comme le chiffre frappé d'un disque ou un marquage de salle ; un grand chiffre tient dans la largeur d'un téléphone |
| Corps, libellés, formules | **Barlow** (400-600) et **Barlow Semi Condensed** pour les libellés serrés | grotesque d'inspiration signalétique routière, ronde sans être molle ; chiffres tabulaires (`tnum`) pour la feuille de calcul |
| Temps | **Afficheur à segments** dessiné en SVG (composant, pas une police) | le chrono mural ; un SVG garde les segments éteints visibles et des segments nets à toute taille |

Chargement : `next/font/google` (fichiers servis par l'app, mis en cache par le service worker, donc disponibles
hors ligne). Sous-ensemble latin + latin-ext. Jamais Inter, jamais de mono.

## 5. Composants signature

| Composant | Ce qu'il reproduit | Piste technique |
| --- | --- | --- |
| **Afficheur** | le chrono mural à 7 segments, segments éteints visibles | SVG, 7 polygones par chiffre + deux-points, `--led` / `--led-eteint`, halo par `filter: drop-shadow` précalculé |
| **Barre chargée** | la barre olympique vue de face, disques à mettre de chaque côté | calcul glouton charge → disques (barre 20 kg), SVG, hauteur et épaisseur proportionnelles aux vrais disques |
| **Lampes d'arbitre** | les trois lampes du juge de force | 3 cercles ; validation = blanc, reps sous la cible = ambre, éteintes = à faire |
| **Ligne de série** | la ligne du carnet de salle | `82,5 kg × 8 @8` en Big Shoulders, pas de ±2,5 kg et ±1 rep au pouce, cible de 44 px minimum |
| **Étiquette de calibrage** | la tolérance gravée sur un disque calibré | chaque chiffre clé porte un repère ; il déplie la formule ligne par ligne, valeurs substituées, source citée |
| **Rack du jour** | trois barres de rack où l'on « charge » les macros | barres horizontales, remplissage en craie pleine (protéines), hachurée (glucides), pointillée (lipides), toujours nommées |
| **Courbe de pesée** | la balance qui ment et la tendance qui ne ment pas | SVG : pesées brutes en points de poussière de craie, tendance EMA en trait de craie plein |
| **Moletage** | le quadrillage en losanges de la barre | motif SVG répété, séparateur et poignée des feuilles glissantes |
| **Rack de navigation** | les emplacements d'un rack de disques | barre du bas ; l'emplacement actif reçoit un trait craie, les autres restent en acier |

## 6. Effets et mouvement (au maximum, dans la matière de la salle)

| Effet | Lien avec l'objet réel | Recette | Où |
| --- | --- | --- | --- |
| **Auto-test à l'allumage** (moment orchestré) | un chrono mural affiche `88:88` à la mise sous tension | tous les segments à 100 % pendant 320 ms, extinction en 120 ms, puis la vraie valeur segment par segment (stagger 18 ms) | ouverture de la séance, premier repos |
| Tic des segments | les segments basculent, ils ne glissent pas | `opacity` 0 ↔ 1 en 60 ms `steps(2)` ; halo qui retombe en 400 ms `ease-out` | Afficheur |
| Pré-décompte | les 10 dernières secondes changent de couleur et clignotent | passage `--led` → `--ambre`, clignotement 1 Hz (`opacity` 1 → 0,35), `navigator.vibrate(30)` à 0 | Afficheur |
| **Lampes du juge** | les trois lampes s'allument presque ensemble | 3 × `opacity`+`scale(.85→1)` 140 ms, stagger 70 ms, `cubic-bezier(.2,.9,.3,1)`, `vibrate(15)` | validation de série |
| **Chargement des disques** | on enfile les disques sur le manchon | chaque disque `translateX(±120%) → 0` en 240 ms `cubic-bezier(.2,.9,.3,1.15)`, stagger 50 ms, du plus lourd au plus léger | Barre chargée, à chaque changement de charge |
| **Nuage de magnésie** | la craie qui part en poussière quand on frappe les mains | 24 particules `--craie` (canvas), montée et dissipation 700 ms ; seulement sur un record (e1RM battu) | après validation d'une série record |
| Tendance qui se trace | un trait de craie tiré d'un geste | `stroke-dashoffset` 900 ms `cubic-bezier(.6,0,.2,1)`, puis les pesées brutes apparaissent en 300 ms | Courbe de pesée |
| Gravure de la formule | les lignes se gravent l'une après l'autre | `clip-path: inset(0 100% 0 0) → inset(0)` 160 ms par ligne, stagger 60 ms | Étiquette de calibrage dépliée |
| Remplissage du rack | les macros se chargent comme une barre de rack | `scaleX` 0 → valeur en 500 ms `cubic-bezier(.2,.9,.3,1)`, stagger 80 ms | Rack du jour |
| Moletage sous le pouce | l'acier moleté accroche la lumière | à l'appui, motif de moletage de `--acier` à `--acier-clair` en 90 ms | boutons ±, poignées |

Garde-fous : tout est coupé sous `prefers-reduced-motion` (valeurs finales directes, pas de vibration, pas de
particules) ; chaque écran est complet au repos ; seules `opacity`, `transform`, `filter` et `stroke-dashoffset`
s'animent ; le halo ne touche jamais le texte courant.

## 7. Illustrations et icônes

Pictogrammes dessinés pour le projet, **trait d'acier** : 1,75 px à 24 px, extrémités carrées, angles vifs, pas de
remplissage sauf le disque. Jeu de base : afficheur (Aujourd'hui), barre chargée (Séance), assiette et couteau (Repas),
courbe et balance (Bilan), clé à molette de rack (Réglages), lampe allumée / éteinte (états). Le **moletage** est le
motif récurrent : séparateurs, états vides (« Aucune séance : la barre est vide », barre nue dessinée), chargement.
Pas de Lucide dans les écrans de l'app (les composants repris de la phase 0 sont redessinés au fil des écrans).

## 8. Ce qu'il ne faut pas faire

- Anneaux d'activité, camemberts de macros, jauges circulaires à dégradé : c'est Apple Fitness et MyFitnessPal.
- Cartes blanches empilées avec miniatures d'exercices : c'est Hevy et Strong.
- Rouge pour une erreur, une alerte ou un dépassement : le rouge est le temps.
- Couleur de disque hors d'un disque (macros, boutons, graphiques).
- Félicitations, badges, séries de jours, confettis, citations de motivation, mascotte, photo de culturiste, emoji.
- Moules de Killian : quasi-noir bleuté + cyan (moule maison 2026), violet ou vert néon (dashboard dev),
  Inter / Geist, `rounded-lg` + ombre floue identiques partout, étiquette mono en capitales au-dessus de chaque titre.
- Néon décoratif : le halo n'existe que sur un segment ou un voyant allumé.
- Un deuxième thème clair « pour le dimanche » : un seul thème.

## Liens

- Design System : https://claude.ai/artifact/CTEb4PH6dZN4k3fb5SCBCG
- Canevas des variantes : https://claude.ai/artifact/VmsERrxM1C2F629YcJtX5g (retenue : A, le chrono d'abord)
- Planche d'évolution : https://claude.ai/artifact/1tCkj9hbTjpuGJmggzcLDm (`design/planche/`)
- Maquette codée de l'écran de séance : `/vitrine` (absente en production)
