# Direction artistique

> **v2 (22/10/2026), « l'instrument » élevé à tous les écrans.** Même âme que la retouche 1 (noir neutre, signal
> lime en lumière, Hanken Grotesk + Geist Mono, anneau de repos, calcul déplié) ; la v2 ne remplace rien, elle tient
> au même niveau les écrans codés après la première passe (repas, bilan, profil, réglages, onboarding, accueil,
> connexion, pages de signal) et règle la DA de 390 px à la 4K. Ajouts : § 2.1, § 5 bis, § 6 bis, § 9.
>
> Version précédente : **retouche 1, « l'instrument »** (20/10/2026). Elle remplace la passe 1 « tableau d'affichage
> de la salle » (chrono LED à segments, disques IPF colorés, craie, moletage), rejetée par Killian le jour même :
> « ça fait jouet, ça fait pas clean, propre, genre obsidian-web ou les artifacts JARVIS ». Les objets de salle ne
> déguisent plus l'interface ; il en reste un seul détail, le plan de charge de la barre, dessiné en schéma.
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
- **Registre** : **clean**, comme les pages JARVIS (« Poste de nuit ») et obsidian-web que Killian cite en
  référence : net, récent, calme, précis. Ni objet de salle littéral, ni jouet, ni app de fitness. **Fond sombre**
  neutre, contraste fort, une seule couleur d'accent. Sombre pour la salle (lecture à un mètre sous les néons, OLED, pas d'éblouissement).
  Un seul thème : le dimanche garde le même fond, il gagne seulement de la place pour le texte.
- **Affordances de l'origine à garder** : aucune (thème provisoire de la phase 0). On garde seulement les acquis
  techniques : cibles tactiles ≥ 44 px, encoches iOS (`pt-safe`, `pb-safe`), barre du bas au pouce.

## 1. Le principe : c'est un instrument de précision, pas une salle de sport

L'app mesure, calcule et montre ses calculs. Elle a la tenue d'un bon instrument : un fond noir mat, des chiffres
nets et fins, des filets d'un pixel, et une seule lumière qui dit « ça avance ». Rien n'y est décoratif, rien n'y
félicite ; tout y est lisible d'un coup d'œil, à un mètre, entre deux séries.

1. **Un chiffre principal par écran**, grand et fin (temps de repos, charge, kcal restantes).
2. **Une seule couleur, le signal**, portée en lumière : l'arc du repos qui se consume, la série validée, l'élément
   actif. Tout le reste est en gris neutres étagés.
3. **Chaque chiffre clé déplie son calcul** : formule, valeurs substituées, source publiée.

**Test d'échec : si un écran ressemble à une app de fitness (Hevy, Strong, MyFitnessPal : couleurs vives, badges,
illustrations) ou à un objet de salle (LED, disques colorés, craie, métal), il est raté.**

## 2. Structure de page

| Élément | Traitement |
| --- | --- |
| Fond | `--fond` noir neutre, grain à 4 % et vignette douce ; aucune teinte |
| Surfaces | trois niveaux par la seule luminosité (`creux` < `fond` < `surface` < `surface-haute`), filet 1 px `--filet`, lustre en haut, ombre profonde ; rayon 0,75 rem |
| Titres | Hanken Grotesk 600, approche serrée (−0,025 em), casse normale |
| Étiquettes | Geist Mono 0,75 rem, capitales espacées, `--texte-3` |
| Séparateur | filet 1 px, jamais de motif |
| Navigation | barre du bas au pouce (mobile) ; colonne à gauche dès 64 em ; l'actif = picto au signal + filet lumineux |

### 2.1 Responsive

Échelle racine **v2** `clamp(1rem, 0.62vw + 0.6rem, 2.25rem)` (16 px au téléphone, ≈ 21 px en Full HD, ≈ 25 px en 2K,
≈ 33 px en 4K : l'interface grandit au lieu de laisser un îlot ; v1 : `clamp(1rem, 0.42vw + 0.86rem, 1.625rem)`) ; contenu `min(100%, 110rem)` centré ; gouttières
`clamp(1rem, 3vw, 3rem)`. Séance : une colonne sur mobile (anneau, prochaine série, séries, actions), deux colonnes
dès 64 em. Connexion : marque et formulaire côte à côte dès 64 em, bloc `min(100%, 90rem)` centré (pas d'îlot en 4K).
Zéro valeur absolue de mise en page (`valeurs-absolues.py`).

## 3. Couleurs

### 3.1 Sémantique verrouillée

| Couleur | Sens |
| --- | --- |
| Signal `#c6f24e` (texte `#d4f77a`) | **ce qui avance maintenant** : repos qui s'écoule, série validée, cible atteinte, élément actif, focus. En lumière ou en trait, jamais en aplat |
| Alerte `#ff6b5e` | une erreur, une suppression. En texte et filet, jamais en fond |
| Inverse `#e4e4e6` | le bouton principal (clair sur noir), jamais coloré |
| Gris `--texte` / `-2` / `-3` | tout le reste ; les macros se distinguent par la luminosité du trait (protéines clair, glucides moyen, lipides sombre) |
| Impression | la feuille de l'écran « imprimer » est un aperçu du papier : fond blanc `#fff`, encre noire `#000`, gris `#3a3a3a` pour les mesures et étiquettes, filets `#bdbdbd`, posée sur le fond sombre de l'app. Seule exception au thème unique, voulue ; aucun signal, aucun rouge. À l'impression, la feuille seule (`app/styles/imprimable.css`) |

### 3.2 Tokens

Source : `app/styles/tokens.css`. Fond `#0b0b0c`, creux `#060607`, surface `#131314`, surface haute `#1b1b1d`,
filet `#232325`, contour `#303033`, texte `#ededed` / `#a1a1a6` / `#86868b`.
Plafonds : lueur du signal `0 0 6px α 0,6 + 0 0 18px α 0,2` ; lueur du pointeur α ≤ 0,07 ; grain 0,04 ;
contrastes : texte 17:1, texte-2 7,6:1, texte-3 5,3:1, signal 14:1 sur le fond.

## 4. Typographie

| Rôle | Police | Pourquoi |
| --- | --- | --- |
| Interface, titres, grands chiffres | **Hanken Grotesk** (250 à 600, chiffres tabulaires) | grotesque nette et récente ; en graisse fine, les grands chiffres restent élégants et lisibles de loin |
| Étiquettes, valeurs de tableau, formules | **Geist Mono** | chasse fixe pour aligner les calculs ; petites capitales espacées pour les étiquettes |

Chargées par `next/font/google` (auto-hébergées, disponibles hors ligne).

## 5. Composants signature

| Composant | Ce qu'il fait | Fichier |
| --- | --- | --- |
| **Anneau de repos** | arc du signal qui se consume (pointe lumineuse), graduations fines, temps en grand au centre ; les 10 dernières secondes respirent | `components/signature/AnneauRepos.tsx` |
| **Plan de charge** | la barre vue de face en schéma monochrome, disques à enfiler de chaque côté, calculés (`lib/training/disques.ts`) | `PlanDeCharge.tsx` |
| **Ligne de série** | `Série n · charge × reps · point` ; la prochaine relevée avec un filet de signal à gauche | `app/vitrine/SeanceRepos.tsx` |
| **Point de série** | allumé (validée), cerclé de signal (sous la cible), éteint (à faire) | `PointSerie.tsx` |
| **Calcul déplié** | le chiffre clé, puis ses lignes de calcul gravées une à une, et la source | `CalculDeplie.tsx` |
| **Jauges des macros** | traits de 0,25 rem, luminosité par macro, signal quand la cible est atteinte | `JaugesMacros.tsx` |
| **Emblème** | un H tracé comme une barre vue de face (deux disques, une barre), un point de signal au centre | `Embleme.tsx`, `design/embleme/instrument.svg` |

## 5 bis. Composants signature ajoutés en v2

| Composant | Ce qu'il fait | Où | Fichier |
| --- | --- | --- | --- |
| **Réglet** | la graduation d'un instrument (traits fins tous les 0,625 rem, majeurs tous les 5 rem) sous chaque titre d'écran ; quand l'écran mesure quelque chose, le trajet parcouru se trace au signal jusqu'à un curseur lumineux | en-tête de tous les écrans ; part mangée (Aujourd'hui, Repas, total du jour) ; part de la séance faite (carnet) | `components/signature/Reglet.tsx` |
| **Cadran du jour** | même logique d'arc que l'anneau de repos, partout dans l'app : l'arc au signal porté en lumière (trait 2, lueur fine) se remplit de la part de la cible mangée, pointe claire au bout ; trois anneaux fins intérieurs en gris étagés (protéines, glucides, lipides) ; les kcal restantes au centre (taille en `cqi`). Une seule composition : cadran centré à 62 % de la surface (borné à 48 dvh), lecture Mangé · Cible · Lignes puis les trois macros en colonnes dessous | Aujourd'hui (mobile : macros visibles sans défiler) | `Cadran.tsx`, `ResteDuJour.tsx` |
| **Lecture** | trois lignes mono alignées à droite (mangé, cible, lignes notées), filets d'un pixel | à côté du cadran | `ResteDuJour.tsx` |
| **Anneau de marque** | le cadran sans chiffre, décoratif : sur l'entrée l'arc se trace une fois jusqu'à 72 % autour de l'emblème ; sur les pages de signal il reste presque vide (4 %) | connexion, première connexion, consentement, 404, hors ligne, erreur | `AnneauMarque.tsx` |
| **Panneau** | la Card shadcn réécrite : tête à filet, filet lumineux en haut, corps aéré, textes d'aide à 0,875 rem ; variante alerte (filet rouge) pour l'effacement | réglages, confidentialité, connexion, consentement | `app/styles/panneaux.css` (`[data-slot=card]`) |
| **Interrupteur** | rail sombre, curseur gris qui glisse et s'allume au signal quand il est actif | consentements, rappel de pesée | idem (`[data-slot=switch]`) |
| **Trace** | une barre d'un trait, proportionnelle (tonnage de chaque séance face à la plus lourde) ; passe au signal au survol | historique des séances | `.trace` dans `instrument.css` |
| **Fiche de séance** | séries, durée, volume prévu en grands chiffres fins, avant de commencer | avant la séance (colonne de droite au bureau) | `AvantSeance.tsx` |
| **Barres de séries** | chaque série notée en barre fine (hauteur = répétitions, au signal sur un exercice record), la charge écrite dessous ; tonnage de l'exercice en trace | détail de séance, fin de séance | `BilanFin.tsx` |
| **Répartition** | les kcal du jour partagées entre protéines, glucides, lipides : une barre en trois gris, graduée aux dixièmes | calcul de départ, profil | `ApercuCibles.tsx` |
| **Jauge de volume** | séries par muscle et par semaine sur un rail ; la zone cible (10 à 20) en bande claire, le trait blanc quand il y tombe | programme | `ChoixProgramme.tsx` |
| **Cadran de fond** | le grand cadran gradué vide derrière une page de signal (bureau) | 404, hors ligne, erreur | `AnneauMarque.tsx` (`CadranFond`) |
| **Jauges graduées** | le rail des macros porte des repères aux quarts, le pourcentage en mono à côté de la valeur | Aujourd'hui, Repas | `JaugesMacros.tsx` |

## 6. Effets et mouvement

| Effet | Recette | Où |
| --- | --- | --- |
| Arc qui se consume | `stroke-dashoffset`, 1 s linéaire par tic ; entrée 0,9 s `cubic-bezier(.6,0,.2,1)` ; pointe en `drop-shadow` | anneau |
| Pré-décompte | `opacity` 1 → 0,45, 1 s, `steps(2)` | 10 dernières s |
| Lueur qui suit le pointeur | dégradé radial à `--px/--py`, α 0,07, 0,3 s | surfaces `data-lueur` |
| Survol des surfaces | filet qui s'éclaircit + ombre plus profonde | surfaces, boutons à contour (lueur du signal) |
| Cascade d'arrivée | `translateY(.625rem)` + `opacity`, 420 ms, décalage 55 ms | blocs d'un écran |
| Point qui s'allume | `scale(.4 → 1.25 → 1)` + lueur, 600 ms | série validée |
| Calcul gravé | `clip-path` de gauche à droite, 220 ms, décalage 60 ms | lignes de calcul |
| Jauges qui se remplissent | `scaleX(0 → 1)`, 500 ms, décalage 80 ms | macros |
| Disques enfilés | `translateX(±1.5rem)` + `opacity`, 340 ms, décalage 50 ms | plan de charge |

Tout est coupé sous `prefers-reduced-motion` ; la page est complète au repos.

**Règles v2 (passe 3, lisibilité d'abord).** Au téléphone (390 × 844), l'action principale de chaque écran tient
au-dessus du pli : le décor cède avant le geste (anneau de repos réduit, « +30 s / Passer le repos » sous l'anneau ;
pesée et séance sous le cadran du jour). Le réglet n'apparaît que là où il mesure une donnée (Aujourd'hui, Repas,
Séance) ; ailleurs, un filet simple. Chaque anneau du cadran a sa légende au même trait et à la même luminosité ; le
trait au signal légende l'arc des kcal. L'action principale d'une saisie (« Valider la série ») est au signal en
lumière : filet lime, lueur, texte lime, jamais d'aplat. En mono, l'espace des milliers est ramenée à une espace fine
(`word-spacing` négatif sur les classes chiffrées).

**Règles v2 (passe 4, la hiérarchie d'usage avant l'effet).** Ce qui est dû remonte en premier : le rappel du bilan
ouvre Aujourd'hui (une ligne au pouce), la nouvelle cible et « Appliquer » ouvrent le Bilan (haut de la colonne de
droite au bureau, haut de l'écran au pouce). Une seule action principale par écran, et elle est le bouton inverse clair
(texte noir sur blanc) : « Valider la série » compris ; le lime n'y vient qu'en lumière, au focus et à l'appui. Au pouce,
une barre collante peut porter l'action finale (profil : chiffre + « Enregistrer »). Le réglet ne reste que là où il se
lit contre une valeur écrite (Aujourd'hui, total de Repas, progression de séance) ; Avant-séance et l'en-tête de Repas
reviennent au filet. Repos : l'anneau garde sa taille d'origine, flèches d'exercice sur la ligne du titre, la légende
donne le total (« sur 3:00 », « exo précédent » quand le repos vient de l'exercice fini). Détail de séance : plus de
barres par série (presque égales, elles ne disaient rien) ; les séries en chiffres, le tonnage en trace large sur une
échelle annoncée (0 → tonnage max). Courbe du bilan : l'aire part du premier point (pas d'angle à gauche), un trait
pointillé nomme le dimanche du bilan, la date de fin dit « dernière pesée ». Macros : une seule lecture (la légende du
cadran), plus de carte « Macros du jour » en double.

**Finition passe 4.** Tout réglet porte sa lecture en étiquette mono au bout de la graduation (« 1 296 / 2 221 kcal »,
« séance · 9 / 20 séries », « 58 % de la cible ») ; sans donnée à écrire, un filet. Connexion : la passkey (Face ID)
est le bouton principal plein, le mot de passe passe en contour. Repas au pouce : le total du jour et « Les repas »
avant la recherche et les favoris. Anneaux des macros plus épais (2,25) sur une piste marquée. Les « trous » dans les
mots des captures (« déj eu ner ») ne venaient pas de la police ni du CSS : Chromium sans tête force un hinting
« full » qui arrondit l'avance de chaque glyphe au pixel ; les captures se font avec `--font-render-hinting=none`
(rendu d'un vrai navigateur). Le `text-rendering: geometricPrecision` de la passe 2, sans effet, est retiré.

**Règles de texte v2 (passe 2).** Capitales mono espacées réservées aux étiquettes courtes (≤ 32 signes) ; une lecture
plus longue sous un titre passe en texte courant. `text-rendering: geometricPrecision` sur le corps : sans lui, les petits
textes gris prennent des trous. Dates au format français partout (champ de naissance maison JJ/MM/AAAA en mono).

## 6 bis. Effets ajoutés en v2

| Effet | Recette | Où |
| --- | --- | --- |
| Réglet qui se trace | `transform: scaleX(0 → 1)`, 700 ms `--courbe-douce` ; le parcouru 1,1 s après 250 ms ; curseur en `opacity` à 1,2 s | en-têtes |
| Cadran qui se remplit | `stroke-dashoffset` 1 → part, 1,3 s `--courbe-douce` ; pointe au signal en `opacity` à 1,3 s | Aujourd'hui |
| Arc de marque | `stroke-dashoffset` 1 → 0,28, 2,4 s `--courbe-douce`, lueur fine 2 px / 6 px | entrée |
| Filet lumineux | 1 px en tête de chaque surface et panneau, dégradé blanc α 0,09 ; au signal (α 0,7) sur une surface active | partout |
| Aire de la tendance | dégradé vertical α 0,10 → 0 sous la tendance, dévoilé par le même masque que le trait ; aplomb pointillé au signal (α 0,55) sous la dernière valeur | bilan |
| Trace qui se remplit | `scaleX`, 600 ms, décalage 40 ms par ligne | historique |
| Interrupteur qui s'allume | `translate` 250 ms + lueur du signal 400 ms | réglages, consentement |
| Balayage de chargement | dégradé α 0,06 au signal qui traverse chaque bloc, 1,4 s linéaire | chargement |
| Halo d'ambiance | radial α 0,045 au signal derrière la marque, fixe | écrans d'entrée |

## 7. Icônes

Pictogrammes maison (`Picto.tsx`), trait de 1,6, extrémités et angles arrondis, sans remplissage. Pas de lucide.
État vide : la barre nue en plan de charge.

## 8. Interdits

- Objets de salle littéraux : afficheur à segments, disques de couleur, craie, moletage, métal, néons de salle.
- Plus d'une couleur d'accent ; le signal en aplat ou en grand fond.
- Codes de couleur de fitness (rouge = effort, vert = bon, badges, flammes, confettis).
- Typographies condensées « sport » en capitales.
- Le rouge pour autre chose qu'une erreur.
- Le kit shadcn par défaut (thème d'origine, cartes `rounded-xl` à ombre floue claire, lucide).

## 9. Écrans (v2) : composition et signature de chacun

| Écran | Composition (mobile → bureau) | Signature et effets |
| --- | --- | --- |
| Connexion, première connexion | mobile : tout centré, la marque dans l'anneau gradué au-dessus du panneau. Bureau : une seule composition serrée au centre, marque et panneau reliés par une graduation verticale | arc de marque, halo d'ambiance, panneau |
| Consentement (onboarding 1) | même cadre que l'entrée : bouclier dans l'anneau presque vide, « Étape 1 sur 2 », texte ; panneau des interrupteurs | interrupteurs au signal |
| Calcul de départ (onboarding 2), Profil | en-tête à réglet ; champs et pastilles à gauche, aperçu des cibles collant à droite | pastilles à point de signal, chiffres qui s'allument au recalcul |
| Aujourd'hui | en-tête à réglet mesuré (part mangée) ; rappel du bilan ; cadran du jour (kcal + macros) + lecture + calcul ; colonne de droite : pesée, séance | cadran, réglet, jauges graduées |
| Séance (série, repos) | en-tête d'exercice à réglet mesuré (part de la séance faite) ; éditeur ou anneau de repos ; séries. Bureau : le carnet tient la hauteur de l'écran (anneau jusqu'à 58 dvh, chiffres de l'éditeur à 10 dvh), pied en bas | anneau, plan de charge, point de série |
| Avant la séance | liste des exercices ; fiche de séance + « Commencer » (collants à droite au bureau) | fiche en grands chiffres fins |
| Historique | une ligne par séance : date, nom, trace du tonnage, chiffres | traces |
| Repas | en-tête à réglet mesuré ; recherche, favoris, récents à gauche ; total du jour (réglet + jauges) en tête de la colonne de droite, puis la journée | veille lumineuse de la recherche, repas actif au filet de signal |
| Bilan | courbe (aire + aplomb) et bilan en clair à gauche ; dépense, cible, entraînement à droite | balayage, aire, dernier point au signal |
| Réglages, confidentialité | panneaux en grille `auto-fit minmax(min(100%, 30rem), 1fr)` | panneaux, interrupteurs, zone d'effacement au filet d'alerte |
| Politique | titre collant à gauche, sections en surfaces à droite | réglet, filets lumineux |
| 404, hors ligne, erreur | centrés, picto dans l'anneau presque vide | anneau de marque |

Les libellés en mono capitales (« moule IA » dans `moules.md`) sont gardés : ils ont un rôle écrit depuis la v1, les
étiquettes d'un instrument, et ne surmontent que les lectures (jamais un titre de section décoratif).

## Liens

- Design System : https://claude.ai/artifact/CTEb4PH6dZN4k3fb5SCBCG
- Canevas des variantes : https://claude.ai/artifact/VmsERrxM1C2F629YcJtX5g (retenue : A, le chrono d'abord)
- Planche d'évolution : https://claude.ai/artifact/1tCkj9hbTjpuGJmggzcLDm (`design/planche/`)
- Maquette codée de l'écran de séance : `/vitrine` (absente en production)
