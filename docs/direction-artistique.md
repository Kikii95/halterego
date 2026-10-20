# Direction artistique

> Version de travail : **retouche 1, « l'instrument »** (20/10/2026). Elle remplace la passe 1 « tableau d'affichage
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

Échelle racine `clamp(1rem, 0.42vw + 0.86rem, 1.625rem)` ; contenu `min(100%, 110rem)` centré ; gouttières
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

## Liens

- Design System : https://claude.ai/artifact/CTEb4PH6dZN4k3fb5SCBCG
- Canevas des variantes : https://claude.ai/artifact/VmsERrxM1C2F629YcJtX5g (retenue : A, le chrono d'abord)
- Planche d'évolution : https://claude.ai/artifact/1tCkj9hbTjpuGJmggzcLDm (`design/planche/`)
- Maquette codée de l'écran de séance : `/vitrine` (absente en production)
