C'est un instrument de précision, pas une salle de sport. L'app mesure, calcule et montre ses calculs, avec la tenue d'un bon instrument : un fond noir mat, des chiffres nets et fins, des filets d'un pixel, et une seule lumière qui dit « ça avance ». Rien n'y est décoratif, rien n'y félicite ; tout se lit d'un coup d'œil, à un mètre, entre deux séries.

**Test d'échec : si un écran ressemble à une app de fitness (Hevy, Strong, MyFitnessPal : couleurs vives, badges, illustrations) ou à un objet de salle (LED, disques colorés, craie, métal), il est raté.**

Trois règles tiennent tout le reste :

1. Un chiffre principal par écran, grand et fin (temps de repos, charge, kcal restantes).
2. Une seule couleur, `signal`, portée en lumière. Tout le reste est en gris neutres étagés.
3. Chaque chiffre clé déplie son calcul : formule, valeurs substituées, source publiée (CalculDeplie).

## Voix

- Parle comme un instrument : court, au présent, chiffré. « Repos 1:30 », « 82,5 × 8 », « Prochaine série », « Par côté 25 · 5 · 1,25 kg ».
- Tutoie Killian. Jamais « Bravo champion », jamais de point d'exclamation, jamais d'emoji, jamais de badge ni de série de jours.
- Écris l'unité (`kg`, `kcal`, `g`) avec la virgule décimale française ; les milliers séparés par une espace (« 3 064 kcal »).
- Un verbe à l'infinitif sur les boutons (« Passer le repos », « Valider la série »), ou une valeur (« +30 s »).

## Couleur = sens

- Pose chaque page sur `fond` (classe `body.fond` : grain à 4 % et vignette douce, aucune teinte).
- Étage les surfaces par la seule luminosité : `creux` < `fond` < `surface` < `surface-haute`. Toute surface (`.surface`) porte un filet de 1 px en `filet`, le lustre du haut et l'ombre `ombre-relief` ; au survol, le filet passe en `contour` et l'ombre en `ombre-survol`.
- `signal` dit **ce qui avance maintenant** : l'arc du repos qui se consume, la série validée, la cible atteinte, l'élément actif, le focus. Toujours en lumière (`lueur`, `--lueur-fine`) ou en trait ; jamais en aplat, jamais en grand fond. Quand il porte du texte, prends `signal-texte`.
- `alerte` dit une erreur ou une suppression, en texte et en filet, jamais en fond, jamais pour l'effort.
- `inverse` est le fond du bouton principal, texte en `sur-inverse`. Jamais un bouton coloré.
- Le texte : `texte` pour l'essentiel et les grands chiffres, `texte-2` pour le secondaire, `texte-3` pour les étiquettes, unités, formules et sources. Les trois tiennent 4,5:1 sur `fond`, `surface` et `surface-haute` (contrastes exacts dans les notes des tokens).
- Les macros se distinguent par la luminosité du trait, jamais par la teinte : protéines en `texte`, glucides en `texte-2`, lipides en `texte-3` (JaugesMacros).
- Un seul thème, `instrument`, sombre pour la salle (lecture à un mètre sous les néons, OLED, pas d'éblouissement). Le bilan du dimanche garde le même fond ; il gagne seulement de la place pour le texte.
- Le focus : outline 1,5 px `signal` décalé de 2 px, plus l'ombre `anneau`.

## Typographie

- **Hanken Grotesk** (`texte`) : interface, titres, grands chiffres. Les grands chiffres en graisse fine (200 à 250) et chiffres tabulaires : `anneau-temps`, `charge-geante`, `valeur-calcul`. Titres en `titre-ecran` (600, approche −0,025 em, casse normale, alignés à gauche). Texte courant en `corps`, sources en `source` (italique).
- **Geist Mono** (`chiffre`) : étiquettes (`etiquette`, classe `.libelle` : 0,75 rem, capitales espacées de 0,08 em, `texte-3`), valeurs de séries (`valeur-serie`) et formules (`formule`), pour aligner les calculs.
- Une unité suit un grand chiffre en petit (`.unite` : 0,36 em, `texte-3`).
- Jamais de typographie condensée « sport » en capitales, jamais Inter, jamais un titre centré.

## Mise en page

- Échelle racine fluide : `html { font-size: clamp(1rem, 0.42vw + 0.86rem, 1.625rem) }`. Contenu `min(100%, 110rem)` centré (`contenu-max`), gouttières `clamp(1rem, 3vw, 3rem)` (`gouttiere`).
- Zéro valeur absolue de mise en page : `rem`, `%`, `clamp()`, `fr`, `dvh`. Seuls les filets et ombres gardent 1 à 2 px.
- Séance : une colonne sur mobile (anneau, prochaine série, séries, actions), deux colonnes dès 64 em. Navigation en barre du bas au pouce, en colonne à gauche dès 64 em.
- Cibles tactiles : `cible-tactile` (2,75 rem) partout, `cible-seance` (3,5 rem) pour les actions de séance.
- Coins : `rayon-carte` pour les surfaces, `rayon-bouton` pour les boutons, `rayon-petit` pour les petites pièces. Séparateur = un filet de 1 px (`.filet`), jamais un motif.

## Mouvement

Tout est coupé sous `prefers-reduced-motion` ; la page est complète au repos. N'anime que `opacity`, `transform`, `filter`, `stroke-dashoffset` et `clip-path`. Courbes : `--courbe-sortie` (arrivées) et `--courbe-douce` (entrée de l'arc).

- L'arc du repos se consume : `stroke-dashoffset`, 1 s linéaire par tic ; entrée 0,9 s ; pointe en `drop-shadow`.
- Pré-décompte des 10 dernières secondes : l'arc et le temps respirent (`opacity` 1 → 0,45, 1 s, `steps(2)`).
- Lueur qui suit le pointeur sur les surfaces `data-lueur` (`fx-lueur-pointeur`, 0,3 s).
- Cascade d'arrivée des blocs : `translateY(.625rem)` + `opacity`, 420 ms, décalage 55 ms.
- Point qui s'allume (600 ms), lignes de calcul gravées (220 ms, décalage 60 ms), jauges qui se remplissent (500 ms, décalage 80 ms), disques enfilés (340 ms, décalage 50 ms).

## Iconographie

- Pictogrammes maison (Pictos, `components/signature/Picto.tsx`) : trait de 1,6, extrémités et angles arrondis, sans remplissage, `currentColor`. Pas de lucide, Feather ou Material ; pas d'emoji ; pas de photo ni d'illustration.
- État vide : la barre nue du plan de charge, et une phrase.
- L'emblème (groupe d'assets Marque) : un H tracé comme une barre vue de face, un point de `signal` au centre. Jamais recoloré, jamais sur fond clair.

## Valeurs portées par le bundle

`components/bundle.css` reprend tels quels `app/styles/cadre.css` et `app/styles/composants.css`, plus ce que `tokens.json` ne sait pas porter : `--lueur-fine` (filtre de lumière), `--lustre` (dégradé du haut des surfaces), `--courbe-sortie`, `--courbe-douce` et `--fx-grain` (0,04). Les classes `.bouton*` traduisent les variantes de `components/ui/button.tsx`.

## Interdits

- Objets de salle littéraux : afficheur à segments, disques de couleur, craie, moletage, métal, néons de salle.
- Plus d'une couleur d'accent ; le `signal` en aplat ou en grand fond.
- Codes de couleur de fitness : rouge = effort, vert = bon, badges, flammes, confettis, anneaux d'activité, camemberts.
- Le rouge (`alerte`) pour autre chose qu'une erreur.
- Le kit shadcn par défaut : thème d'origine, cartes `rounded-xl` à ombre floue claire, icônes lucide.
- Dégradés bleu-violet, cartes à liseré coloré, emoji décoratifs.
