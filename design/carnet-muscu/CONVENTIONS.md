# Carnet Muscu : conventions de la source

Page Artifact « Carnet Muscu » dans la DA HaltèrEgo (`docs/direction-artistique.md`). Contrat de données : cahier
§ 3 du dossier M-2612-084, intouchable. `index.html` est produit, jamais édité à la main.

## Arborescence
- `src/page.html` : coquille (en-tête, bande d'état, navigation, une `<section data-vue>` par vue, minuteur, annonce).
- `src/css/` : `tokens.css`, `composants.css`, `coquille.css`, une feuille par vue (`seance`, `nutrition`, `suivi`, `reglages`, `reperes`, `seances`), `vues.css` (commun), `effets.css`.
- `src/js/` (ordre d'assemblage dans `assembler.mjs`) : `programmes.js`, calculs purs testés (`calculs.js`, `calculs-nutrition.js`,
  `calculs-suivi.js`, `calculs-seances.js`), `outils.js`, `donnees.js`, `routeur.js`, `coquille.js`, `seance-*.js`, `vues-communes.js`,
  `nutrition-*.js`, `suivi-*.js`, `reglages-vue.js`, `reperes-etudes-donnees*.js` (dossier des études, contenu fixe), `reperes-etudes.js`,
  `seances-fiche.js`, `seances-pdf.js`, `seances-vue.js`, `reperes-vue.js`, `demarrage.js`. Plus aucune vue provisoire.
- 300 lignes par fichier, 50 par fonction, aucun nom déclaré deux fois (tout finit dans une seule portée) : l'assembleur refuse sinon.

## Tokens et composants
- Couleurs : `--fond --creux --surface --surface-haute --filet --contour --contour-champ --texte --texte-2 --texte-3 --signal
  --signal-texte --signal-doux --signal-bord --alerte --inverse --sur-inverse`. Le signal ne vit qu'en lumière ou en trait.
- Classes : `.surface` (+ `--active`), `[data-lueur]`, `.btn` + `--inverse` (une par écran), `--contour`, `--allume`, `--alerte`, `.btn-picto`,
  `.champ`, `.choix__bouton[aria-pressed]`, `.etiquette`, `.chiffre` (mono), `.chiffre-principal` + `__valeur` (un par écran), `.pastille`,
  `.reglet`, `.point--plein`, `.vide`, `.squelette`, `.lecture`, `.statut` (+ `--ok`), `.replie`, `.calcul`, `.jauge`, `.trace`, `.mois`.
- JS (`outils.js`) : `el()`, `bouton()`, `vider()`, `picto()`, `pastille()`, `etiquette()`, `reglet()`, `rouler()`, `nombre()`, `dateLongue/Courte()`,
  `annoncer(texte, annuler, durée, texteRétabli)`. Jamais `innerHTML` ; `el.append(null)` écrit « null » : filtrer.
- JS (`vues-communes.js`) : `champSaisie({id, libelle, valeur, mode})` (libellé visible, valeur tirée du brouillon), `valeurDe(id)`,
  `oublier(...ids)`, `groupeChoix()`, `replie(id, titre, résumé, contenu, rendu)`, `calculDeplie(id, lignes, source, rendu)`,
  `jauge()`, `trace()`, `lecture()`, `enteteSection()`, `cascade()`, `garderFocus(rendu)`, `rendreSquelette(vue, titre)`.

## Ajouter une vue
1. Créer `src/js/<vue>-*.js` et `src/css/<vue>.css` ; les ajouter aux listes `JS` et `CSS` de `assembler.mjs`.
2. `rendre<Vue>()` remplit `#vue-<vue>` (titre `h1#<vue>-titre`) ; l'inscrire dans `demarrage.js` par `inscrireVueProtegee`.
3. Trois étages : ce qui attend, le suivi, l'historique replié. Squelette tant que `enAttente("<collection>")`.
4. Au téléphone, l'ordre du DOM est l'ordre d'usage ; au bureau, construire les colonnes (`LARGE.matches`, rendu refait au changement).

## Repères (lot 3)
- Volet choisi par l'ancre : `#seances` → « Séances à proposer », sinon « Études » (`#reperes`, `#regle`, ancres du dossier : la section
  visée s'ouvre). Le sélecteur change l'ancre. Sections repliées par `replie("etude-<id>")`, sources citées en fin de section.
- Séances à proposer : lecture seule de `D.seances_externes` (`calculs-seances.js` lit tolérant : seuls `titre`, `blocs` et `ex[].n`
  sont sûrs). Conseil principal = `CONSEIL_PRINCIPAL`, identique sur toutes les fiches. `ficheSeance(s, {export, enPlace, actions})`.
- PDF : `seances-pdf.js` charge html2canvas et jsPDF depuis cdnjs (SRI) au premier clic, gabarit `.export-pdf` de 24 rem hors écran,
  une page haute (coupe entre blocs au-delà de 14 000 pt), `doc.link` par `a[data-lien-pdf]`, mention du producteur effacée,
  `downloads.save` ; refus lus sur `erreur.code`. Bouton absent tant que `claude.use("downloads")` n'a pas répondu non nul.
## Lire et écrire une collection (`donnees.js`)
- Lire : `D.logs`, `D.plan`, `D.S`, et en tableaux `{id, ...champs}` : `D.meals`, `D.stock`, `D.weights`, `D.programmes`, `D.seances_externes`.
- Écrire : séances par `retenirSeance(id)` ; le reste par `ecrireDoc(col, id, data)` et `supprimerDoc(col, id)`. Une modification part
  du document lu (`sansId(doc)`) pour garder ce qu'un autre auteur y a mis. Destructif : supprimer, puis `annoncer(…, annuler)`.
- Formes écrites par le lot 2 : `meals/m<ts>` `{date, name, kcal, prot, slot, ts}`, `stock/s<ts>` `{name, qty, cat, kcal?, prot?, unit?}`,
  `weights/w<date>` `{date, kg, ts}`, `settings/main` (8 champs, nombre ou null), `plan/main` `{days}`.
- Export : `exporter()` ; « Copier l'export » l'écrit dans le presse-papiers (Réglages).

## Commandes (depuis ce dossier)
`node assembler.mjs` · `node --test tests/calculs.test.mjs` · `node banc/fabriquer.mjs && node banc/construire.mjs` ·
`node banc/ecritures.mjs` (`--vues` : gestes du lot 2 seuls ; gestes nouveaux dans `banc/ecritures-vues.mjs`) ·
`node banc/capturer.mjs` (70 captures dans `captures/`, `--seulement=<motif>` pour itérer) · `node banc/contraste.mjs` ·
`node banc/pdf.mjs` (PDF réel par le faux `downloads` : `banc/sortie/preuve/`, image `captures/pdf-dos-denteles.png` à relire).
Tests : `node --test tests/calculs.test.mjs tests/seances.test.mjs`. Jeux du banc : `une` (le JSON réel), normal (5 séances), volume (102).
Chaque contrôle a `--rouge` (ou `ROUGE=1` pour les tests) : le voir échouer avant d'y croire.
