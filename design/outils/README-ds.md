C'est le tableau d'affichage de la salle, pas une app de fitness. L'information qui compte est affichée en grand, lisible à un mètre entre deux séries, sans décor ; tout est calibré et le montre. **Si un écran ressemble à Hevy, Strong ou MyFitnessPal (cartes blanches, anneaux, camemberts, confettis), il est raté.**

## Voix

- Parle comme un afficheur et un juge : court, au présent, chiffré. « Repos 1:30 », « 82,5 kg × 8 », « Série validée », « Plateau sur 3 séances : on allège ».
- Tutoie Killian. Jamais « Bravo champion », jamais de point d'exclamation, jamais d'emoji, jamais de badge.
- Écris toujours l'unité (`kg`, `kcal`, `g`) avec la virgule décimale française et une espace fine avant l'unité.
- Un chiffre de cible ou de dépense porte toujours son repère « Calcul » (EtiquetteCalibrage).

## Couleur = sens

- Pose chaque page sur `sol` (classe `.sol`, motif de granulés) et chaque panneau sur `boitier` avec l'ombre `arete-usinee`. Aucune autre ombre.
- `led` dit le temps qui court (Afficheur) et rien d'autre. Ne l'emploie jamais pour une erreur ou une alerte.
- `ambre` dit qu'une décision attend : 10 dernières secondes, plateau, deload proposé, cible dépassée. C'est aussi l'anneau de focus (2 px).
- `craie` dit ce qui est fait et validé, et porte le texte ; `craie-2` le secondaire et les formules ; `craie-3` les légendes et sources.
- Les `disque-*` (code IPF : 25 rouge, 20 bleu, 15 jaune, 10 vert, 5 blanc, 2,5 noir, 1,25 chromé) ne vivent que sur un disque dessiné (BarreChargee). Jamais sur une macro, un bouton ou un graphique.
- Les macros ne sont pas codées en couleur mais en matière de craie (RackDuJour) : plein, hachures, points, toujours nommées.
- Un seul thème, `salle`. Le bilan du dimanche garde le même fond.
- Halos : `led-halo` et `ambre-halo` à 0,35 d'alpha maximum, uniquement sur un segment ou un voyant allumé, jamais sur du texte courant.

## Typographie

- `affichage` (Big Shoulders Display) : chiffres lus de loin (`charge-geante`), titres d'écran en capitales (`titre-ecran`), résultats (`valeur`). Toujours en chiffres tabulaires.
- `texte` (Barlow) : `corps`, `formule` (tnum), `source` (italique).
- `serre` (Barlow Semi Condensed) : `libelle`, unités, légendes, `nav`.
- Le temps ne s'écrit jamais en police : il passe par l'Afficheur à segments.
- Jamais Inter, jamais de mono, jamais de titre centré.

## Mise en page

- Aligne à gauche. Un écran de séance montre un chiffre principal énorme ; le reste se lit d'un coup d'œil.
- Sépare deux blocs par un Moletage, pas par un trait gris.
- Cibles tactiles ≥ 3 rem pendant la séance (pouce moite, téléphone sur le banc), ≥ 2,75 rem ailleurs.
- Aucune valeur absolue de mise en page dans l'app : `rem`, `clamp()`, `fr`. Échelle fluide `html { font-size: clamp(1rem, 0.42vw + 0.86rem, 1.625rem) }`. Rack de navigation en bas sur mobile, à gauche dès 64 em.
- Coins : `rayon-boitier` pour les panneaux, `rayon-touche` pour les boutons. Pas de pilule, pas de carte très arrondie.

## Mouvement

Tout vient de la salle, tout est coupé sous `prefers-reduced-motion` et l'écran est complet au repos.

- Auto-test de l'Afficheur à l'ouverture d'une séance : `88:88` pendant 320 ms, extinction, puis la valeur.
- Segments qui basculent (60 ms, `steps`), pré-décompte ambre qui clignote à 1 Hz, vibration à zéro.
- Lampes du juge : 140 ms, décalées de 70 ms, `vibrate(15)`.
- Disques qui s'enfilent sur le manchon : 240 ms `cubic-bezier(.2,.9,.3,1.15)`, décalés de 50 ms, du plus lourd au plus léger.
- Nuage de magnésie (particules de `craie`, 700 ms) seulement sur un record battu.
- Tendance qui se trace (900 ms), formule qui se grave ligne à ligne (160 ms, décalage 60 ms), rack qui se charge (500 ms).
- N'anime que `opacity`, `transform`, `filter`, `stroke-dashoffset`, `clip-path`.

## Iconographie

- Pictogrammes dessinés pour le projet au trait d'acier : 1,75 px à 24 px, extrémités carrées, angles vifs, sans remplissage. Jeu : afficheur (Aujourd'hui), barre (Séance), assiette et couteau (Repas), courbe (Bilan), clé (Réglages).
- Pas de Lucide, Feather ou Material dans les écrans de l'app. Pas d'emoji. Pas de photo d'exercice ni de culturiste.
- États vides : la barre nue dessinée et une phrase (« Aucune séance prévue : la barre est vide »).

## Interdits

- Anneaux d'activité, camemberts, jauges circulaires à dégradé.
- Cartes blanches avec miniatures d'exercices.
- Rouge pour une erreur ; couleur de disque hors d'un disque.
- Félicitations, séries de jours, confettis, citations, mascotte.
- Noir bleuté + cyan, violet ou vert néon, `rounded-lg` + ombre floue partout, carte à liseré coloré, étiquette mono en capitales au-dessus des titres.
